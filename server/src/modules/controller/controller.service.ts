
import { prisma } from "../../app/lib/prisma";
import { Prisma } from "../../../generated/prisma/client";
import type { ControllerAckInput } from "./controller.validation";

export const handleControllerAck = async (
  payload: ControllerAckInput
) => {
  return prisma.$transaction(async (tx) => {
    const state = await tx.junctionState.findUnique({
      where: { junctionId: payload.junctionId },
    });

    if (!state) {
      throw new Error("JUNCTION_STATE_NOT_FOUND");
    }

    if (state.pendingCommandId !== payload.commandId) {
      throw new Error("STALE_OR_INVALID_COMMAND");
    }

    if (!state.pendingCommandSignals) {
      throw new Error("PENDING_COMMAND_SIGNALS_NOT_FOUND");
    }

    if (payload.status === "ACK") {
      const now = new Date();

      let nextPhase = state.transitionPhase;
      let nextDeadline: Date | null = null;
      let nextActiveDirection = state.activeDirection;

      if (state.transitionPhase === "YELLOW") {
        nextDeadline = new Date(now.getTime() + 5000);
      } else if (state.transitionPhase === "ALL_RED") {
        nextDeadline = new Date(now.getTime() + 2000);
      } else if (state.transitionPhase === "GREEN") {
        nextPhase = "IDLE";
        nextActiveDirection = null;
      }

      const updated = await tx.junctionState.updateMany({
        where: {
          id: state.id,
          version: state.version,
          pendingCommandId: payload.commandId,
        },
        data: {
          actualSignals: state.pendingCommandSignals,
          pendingCommandId: null,
          pendingCommandSignals: Prisma.DbNull,
          controllerStatus: "ONLINE",
          transitionPhase: nextPhase,
          transitionEndsAt: nextDeadline,
          activeDirection: nextActiveDirection,
          version: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw new Error("CONCURRENT_STATE_MODIFICATION");
      }

      await tx.auditLog.create({
        data: {
          junctionId: payload.junctionId,
          action: "CONTROLLER_ACK",
          details: {
            commandId: payload.commandId,
            acknowledgedPhase: state.transitionPhase,
            appliedSignals: state.pendingCommandSignals,
            nextPhase,
            nextDeadline,
          },
        },
      });

      return {
        message: "Controller command acknowledged",
        actualSignals: state.pendingCommandSignals,
        transitionPhase: nextPhase,
        transitionEndsAt: nextDeadline,
      };
    }

    const updated = await tx.junctionState.updateMany({
      where: {
        id: state.id,
        version: state.version,
        pendingCommandId: payload.commandId,
      },
      data: {
        mode: "FAIL_SAFE",
        controllerStatus:
          payload.status === "OFFLINE" ? "OFFLINE" : "ONLINE",
        pendingCommandId: null,
        pendingCommandSignals: Prisma.DbNull,
        transitionEndsAt: null,
        version: { increment: 1 },
      },
    });

    if (updated.count !== 1) {
      throw new Error("CONCURRENT_STATE_MODIFICATION");
    }

    await tx.auditLog.create({
      data: {
        junctionId: payload.junctionId,
        action: `CONTROLLER_${payload.status}`,
        details: {
          commandId: payload.commandId,
          phase: state.transitionPhase,
          message:
            "Controller did not confirm the requested signal change",
        },
      },
    });

    return {
      message: `Controller reported ${payload.status}. Junction entered FAIL_SAFE mode.`,
      mode: "FAIL_SAFE",
    };
  });
};
