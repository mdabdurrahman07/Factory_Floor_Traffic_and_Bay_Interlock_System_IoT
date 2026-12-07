
import { randomUUID } from "node:crypto";
import { prisma } from "../../app/lib/prisma";
import {
  advanceTransition,
  type JunctionMachineState,
} from "../../domain/state-machine";
import type { Direction, SignalMap } from "../../domain/safety";

export const processExpiredTransitions = async () => {
  const now = new Date();

  const expiredStates = await prisma.junctionState.findMany({
    where: {
      transitionPhase: {
        in: ["YELLOW", "ALL_RED"],
      },
      transitionEndsAt: {
        lte: now,
      },
      pendingCommandId: null,
      mode: {
        notIn: ["FAIL_SAFE", "DEGRADED"],
      },
    },
  });

  for (const state of expiredStates) {
    try {
      await prisma.$transaction(async (tx) => {
        const machineState: JunctionMachineState = {
          desiredSignals: state.desiredSignals as SignalMap,
          actualSignals: state.actualSignals as SignalMap,
          phase: state.transitionPhase,
          activeDirection: state.activeDirection as Direction | null,
          transitionEndsAt: state.transitionEndsAt,
        };

        const nextState = advanceTransition(machineState, now);
        const commandId = randomUUID();

        const updated = await tx.junctionState.updateMany({
          where: {
            id: state.id,
            version: state.version,
            pendingCommandId: null,
            transitionEndsAt: {
              lte: now,
            },
          },
          data: {
            desiredSignals: nextState.desiredSignals,
            pendingCommandSignals: nextState.desiredSignals,
            pendingCommandId: commandId,
            transitionPhase: nextState.phase,
            transitionEndsAt: null,
            version: {
              increment: 1,
            },
          },
        });

        if (updated.count !== 1) {
          return;
        }

        await tx.auditLog.create({
          data: {
            junctionId: state.junctionId,
            action: "TRANSITION_COMMAND_CREATED",
            details: {
              commandId,
              previousPhase: state.transitionPhase,
              nextPhase: nextState.phase,
              desiredSignals: nextState.desiredSignals,
            },
          },
        });

        console.log(
          `[Transition] Junction ${state.junctionId}: ${nextState.phase} command created`
        );
      });
    } catch (error) {
      console.error(
        `[Transition] Failed for junction ${state.junctionId}:`,
        error
      );
    }
  }
};
