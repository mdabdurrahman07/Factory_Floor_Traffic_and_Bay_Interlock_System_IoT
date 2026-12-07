import { prisma } from "../../app/lib/prisma";
import { Prisma } from "../../../generated/prisma/client";
import type { ControllerAckInput } from "./controller.validation";

export const handleControllerAck = async (payload: ControllerAckInput) => {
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
            appliedSignals: state.pendingCommandSignals,
          },
        },
      });

      return { message: "Controller command acknowledged" };
    }

    const updated = await tx.junctionState.updateMany({
      where: {
        id: state.id,
        version: state.version,
        pendingCommandId: payload.commandId,
      },
      data: {
        mode: "FAIL_SAFE",
        controllerStatus: payload.status === "OFFLINE" ? "OFFLINE" : "ONLINE",
        pendingCommandId: null,
        pendingCommandSignals: Prisma.DbNull,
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
          message: "Controller did not confirm the requested signal change",
        },
      },
    });

    return {
      message: `Controller reported ${payload.status}. Junction entered FAIL_SAFE mode.`,
    };
  });
};
