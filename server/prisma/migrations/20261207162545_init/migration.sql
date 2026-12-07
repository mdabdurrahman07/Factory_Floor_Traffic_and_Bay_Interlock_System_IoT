-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('NORTH', 'SOUTH', 'EAST', 'WEST');

-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('EMERGENCY', 'TRUCK', 'FORKLIFT', 'EMPLOYEE_VEHICLE');

-- CreateEnum
CREATE TYPE "VehicleStatus" AS ENUM ('WAITING', 'CLEARED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('VEHICLE_ARRIVED', 'VEHICLE_CLEARED');

-- CreateEnum
CREATE TYPE "JunctionMode" AS ENUM ('AUTOMATIC', 'MANUAL', 'EMERGENCY', 'DEGRADED', 'FAIL_SAFE');

-- CreateEnum
CREATE TYPE "Signal" AS ENUM ('RED', 'YELLOW', 'GREEN');

-- CreateEnum
CREATE TYPE "TransitionPhase" AS ENUM ('IDLE', 'YELLOW', 'ALL_RED');

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "junctionId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Junction" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Junction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JunctionState" (
    "id" TEXT NOT NULL,
    "junctionId" TEXT NOT NULL,
    "mode" "JunctionMode" NOT NULL DEFAULT 'AUTOMATIC',
    "desiredSignals" JSONB NOT NULL,
    "actualSignals" JSONB NOT NULL,
    "transitionPhase" "TransitionPhase" NOT NULL DEFAULT 'IDLE',
    "activeDirection" "Direction",
    "transitionEndsAt" TIMESTAMP(3),
    "controllerStatus" TEXT NOT NULL DEFAULT 'ONLINE',
    "version" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JunctionState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TelemetryEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "junctionId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "eventType" "EventType" NOT NULL,
    "vehicleType" "VehicleType" NOT NULL,
    "direction" "Direction" NOT NULL,
    "sequenceNo" INTEGER NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TelemetryEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "junctionId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "vehicleType" "VehicleType" NOT NULL,
    "direction" "Direction" NOT NULL,
    "status" "VehicleStatus" NOT NULL DEFAULT 'WAITING',
    "lastSequenceNo" INTEGER NOT NULL,
    "arrivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clearedAt" TIMESTAMP(3),

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditLog_junctionId_createdAt_idx" ON "AuditLog"("junctionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Junction_code_key" ON "Junction"("code");

-- CreateIndex
CREATE UNIQUE INDEX "JunctionState_junctionId_key" ON "JunctionState"("junctionId");

-- CreateIndex
CREATE UNIQUE INDEX "TelemetryEvent_eventId_key" ON "TelemetryEvent"("eventId");

-- CreateIndex
CREATE INDEX "TelemetryEvent_junctionId_createdAt_idx" ON "TelemetryEvent"("junctionId", "createdAt");

-- CreateIndex
CREATE INDEX "Vehicle_junctionId_direction_status_idx" ON "Vehicle"("junctionId", "direction", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_junctionId_vehicleId_key" ON "Vehicle"("junctionId", "vehicleId");

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_junctionId_fkey" FOREIGN KEY ("junctionId") REFERENCES "Junction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JunctionState" ADD CONSTRAINT "JunctionState_junctionId_fkey" FOREIGN KEY ("junctionId") REFERENCES "Junction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TelemetryEvent" ADD CONSTRAINT "TelemetryEvent_junctionId_fkey" FOREIGN KEY ("junctionId") REFERENCES "Junction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_junctionId_fkey" FOREIGN KEY ("junctionId") REFERENCES "Junction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
