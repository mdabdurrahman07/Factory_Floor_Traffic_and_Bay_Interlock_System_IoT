import { randomUUID } from "node:crypto";
import { prisma } from "../../app/lib/prisma";
import { Prisma } from "../../../generated/prisma/client";
import type { JunctionCommandInput } from "./junction.validation";

export const createJunctionCommand = async (
  junctionId: string,
  input: JunctionCommandInput,
) => {
  return prisma.$transaction(async (tx) => {
    const state = await tx.junctionState.findUnique({
      where: { junctionId },
    });

    if (!state) {
      throw new Error("JUNCTION_STATE_NOT_FOUND");
    }

    if (state.pendingCommandId) {
      throw new Error("COMMAND_ALREADY_PENDING");
    }

    if (state.transitionPhase !== "IDLE") {
      throw new Error("TRANSITION_ALREADY_RUNNING");
    }

    if (state.mode === "FAIL_SAFE" || state.mode === "DEGRADED") {
      throw new Error("JUNCTION_NOT_AVAILABLE");
    }

    let targetDirection: "NORTH" | "SOUTH" | "EAST" | "WEST";

    if (input.command === "MANUAL_GREEN_REQUEST") {
      targetDirection = input.direction;
    } else {
      targetDirection = "NORTH";
    }

    const targetGroup =
      targetDirection === "NORTH" || targetDirection === "SOUTH"
        ? ["NORTH", "SOUTH"]
        : ["EAST", "WEST"];

    const actual = state.actualSignals as Record<
      string,
      "RED" | "YELLOW" | "GREEN"
    >;

    if (targetGroup.every((direction) => actual[direction] === "GREEN")) {
      throw new Error("TARGET_GROUP_ALREADY_GREEN");
    }

    const desiredSignals = {
      ...actual,
      [actual.NORTH === "GREEN" ? "NORTH" : "SOUTH"]:
        actual.NORTH === "GREEN" || actual.SOUTH === "GREEN" ? "YELLOW" : "RED",
      [actual.EAST === "GREEN" ? "EAST" : "WEST"]:
        actual.EAST === "GREEN" || actual.WEST === "GREEN" ? "YELLOW" : "RED",
    };

    const commandId = randomUUID();

    const updated = await tx.junctionState.updateMany({
      where: {
        id: state.id,
        version: state.version,
        pendingCommandId: null,
      },
      data: {
        desiredSignals,
        pendingCommandId: commandId,
        pendingCommandSignals: desiredSignals,
        transitionPhase: "YELLOW",
        activeDirection: targetDirection,
        transitionEndsAt: new Date(Date.now() + 5000),
        mode: input.command === "MANUAL_GREEN_REQUEST" ? "MANUAL" : "AUTOMATIC",
        version: { increment: 1 },
      },
    });

    if (updated.count !== 1) {
      throw new Error("CONCURRENT_STATE_MODIFICATION");
    }

    await tx.auditLog.create({
      data: {
        junctionId,
        action: "COMMAND_CREATED",
        details: {
          commandId,
          command: input.command,
          targetDirection,
          desiredSignals,
        },
      },
    });

    return {
      commandId,
      message: "Controller command created",
      desiredSignals,
      status: "PENDING",
    };
  });
};
