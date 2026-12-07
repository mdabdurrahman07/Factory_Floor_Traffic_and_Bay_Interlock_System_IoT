import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../app/lib/prisma";
import { TelemetryInput } from "./telemetry.validation";


export const processTelemetry = async (data: TelemetryInput) => {
  try {
    return await prisma.$transaction(
      async (tx) => {
        // 1. Check junction
        const junction = await tx.junction.findUnique({
          where: { id: data.junction_id },
        });

        if (!junction) {
          throw new Error("JUNCTION_NOT_FOUND");
        }

        // 2. Check duplicate event
        const duplicate = await tx.telemetryEvent.findUnique({
          where: { eventId: data.event_id },
        });

        if (duplicate) {
          return { duplicate: true };
        }

        // 3. Find existing vehicle
        const vehicle = await tx.vehicle.findUnique({
          where: {
            junctionId_vehicleId: {
              junctionId: data.junction_id,
              vehicleId: data.vehicle_id,
            },
          },
        });

        // 4. Reject stale sequence
        if (vehicle && data.sequence_no <= vehicle.lastSequenceNo) {
          throw new Error("STALE_SEQUENCE");
        }

        // 5. Process arrival
        if (data.event_type === "VEHICLE_ARRIVED") {
          if (vehicle?.status === "WAITING") {
            throw new Error("VEHICLE_ALREADY_WAITING");
          }

          await tx.vehicle.upsert({
            where: {
              junctionId_vehicleId: {
                junctionId: data.junction_id,
                vehicleId: data.vehicle_id,
              },
            },
            create: {
              junctionId: data.junction_id,
              vehicleId: data.vehicle_id,
              vehicleType: data.vehicle_type,
              direction: data.direction,
              lastSequenceNo: data.sequence_no,
              arrivedAt: data.timestamp,
              status: "WAITING",
            },
            update: {
              vehicleType: data.vehicle_type,
              direction: data.direction,
              lastSequenceNo: data.sequence_no,
              arrivedAt: data.timestamp,
              clearedAt: null,
              status: "WAITING",
            },
          });
        } else {
          // 6. Process clearance
          if (!vehicle || vehicle.status !== "WAITING") {
            throw new Error("VEHICLE_NOT_WAITING");
          }

          await tx.vehicle.update({
            where: { id: vehicle.id },
            data: {
              status: "CLEARED",
              clearedAt: data.timestamp,
              lastSequenceNo: data.sequence_no,
            },
          });
        }

        // 7. Store event
        await tx.telemetryEvent.create({
          data: {
            eventId: data.event_id,
            junctionId: data.junction_id,
            vehicleId: data.vehicle_id,
            vehicleType: data.vehicle_type,
            direction: data.direction,
            eventType: data.event_type,
            sequenceNo: data.sequence_no,
            occurredAt: data.timestamp,
          },
        });

        // 8. Audit log
        await tx.auditLog.create({
          data: {
            junctionId: data.junction_id,
            action: data.event_type,
            details: {
              vehicleId: data.vehicle_id,
              vehicleType: data.vehicle_type,
              direction: data.direction,
              sequenceNo: data.sequence_no,
            },
          },
        });

        // 9. Calculate queue counts from waiting vehicles
        const queues = await tx.vehicle.groupBy({
          by: ["direction"],
          where: {
            junctionId: data.junction_id,
            status: "WAITING",
          },
          _count: { id: true },
        });

        return {
          duplicate: false,
          queues: {
            NORTH: 0,
            SOUTH: 0,
            EAST: 0,
            WEST: 0,
            ...Object.fromEntries(
              queues.map((q) => [q.direction, q._count.id]),
            ),
          },
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { duplicate: true };
    }

    throw error;
  }
};
