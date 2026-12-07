
# Factory Traffic & Bay Interlock System

An event-driven backend system for managing vehicle traffic at factory-floor junctions. The system processes vehicle telemetry, manages directional queues, coordinates traffic signal transitions, and simulates communication with industrial controllers.

## Features

- Dynamic junction creation
- Vehicle arrival and clearance telemetry
- Idempotent event processing
- Vehicle queue tracking
- Vehicle priority classification
- Manual traffic signal commands
- Controller ACK/NACK/OFFLINE simulation
- Safe signal transition management
- Persistent junction state and audit logs
- Background transition processing

## Technology Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Prisma ORM
- Zod
- node-cron

## Architecture

The application separates HTTP transport, business logic, domain rules, and persistence.

```text
Client / Postman
      |
      v
Express REST API
      |
      v
Validation Layer (Zod)
      |
      v
Application Services
      |
      +------ Domain / Safety Engine
      |
      +------ Scheduling Logic
      |
      v
Prisma ORM
      |
      v
PostgreSQL

Background Transition Processor
      |
      v
Controller Command / ACK Simulation
```

## Safety Rules

1. Conflicting movement groups must never receive GREEN simultaneously.
2. Signal changes must follow GREEN → YELLOW → ALL_RED → GREEN.
3. Signal transition durations:
   - YELLOW: 5 seconds
   - ALL_RED: 2 seconds
4. Actual signals are updated only after controller acknowledgement.
5. Controller failures must not be treated as successful signal changes.

## Signal Transition Lifecycle

1. A command creates a pending YELLOW signal request.
2. The controller acknowledges the command.
3. The yellow clearance timer starts.
4. The transition processor requests ALL_RED.
5. The controller acknowledges ALL_RED.
6. The all-red clearance timer starts.
7. The transition processor requests the target GREEN signal.
8. The controller acknowledges GREEN and the transition completes.

## Vehicle Priority

| Vehicle Type | Priority |
|---|---:|
| EMERGENCY | 1000 |
| TRUCK | 60 |
| FORKLIFT | 30 |
| EMPLOYEE_VEHICLE | 10 |

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/junctions | Create a junction |
| POST | /api/junctions/:id/commands | Submit a junction command |
| POST | /api/telemetry/events | Submit vehicle telemetry |
| POST | /api/controller/ack | Simulate controller acknowledgement |

## Setup Instructions

### Prerequisites

- Node.js
- PostgreSQL database

### Installation

```bash
git clone YOUR_REPOSITORY_URL
cd factory-traffic-system/server
npm install
```

### Environment Variables

Create a `.env` file in the server directory:

```env
PORT=5000
DATABASE_URL="YOUR_POSTGRESQL_CONNECTION_STRING"
```

### Database Migration

```bash
npx prisma migrate deploy
npx prisma generate
```

### Run Development Server

```bash
npm run dev
```

## Concurrency Strategy

The system uses optimistic concurrency control through a version field on junction state records. Conditional updates prevent stale writes from silently overwriting newer state.

The background transition processor also prevents overlapping executions within a single server process.

This in-memory protection does not provide distributed locking across multiple server instances.

## Persistence and Recovery

Junction state, vehicle records, telemetry events, and audit logs are persisted in PostgreSQL.

The transition phase, desired signals, actual signals, and transition deadline are stored so that the system can inspect the current state after a restart.

## Testing

API endpoints were tested using Postman, including:

- Junction creation
- Vehicle arrival and clearance
- Duplicate telemetry events
- Manual signal commands
- Controller ACK
- Controller NACK
- Controller OFFLINE

Domain safety tests were executed using:

```bash
npx tsx src/domain/safety.test.ts
```

TypeScript validation:

```bash
npx tsc --noEmit
```

## Known Limitations

- Controller communication is simulated through REST endpoints.
- MQTT/physical PLC integration is not implemented.
- The background transition processor is designed for a single server instance.
- Distributed locking and multi-instance coordination are not implemented.
- Automatic scheduling and emergency preemption may require further integration and validation.
- Controller timeout handling should be implemented before production deployment.

## AI Tool Usage

AI tools were used as development assistants for discussing architecture, reviewing implementation approaches, debugging TypeScript/Prisma errors, and preparing test scenarios.

All generated suggestions were reviewed and adapted during implementation.

## Project Status

Backend MVP implemented with REST-based telemetry, junction commands, controller acknowledgement simulation, and persistent state management.
