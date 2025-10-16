# Occasion Events Module

## Overview

The Events module provides comprehensive event tracking and management functionality for occasions. It supports various event types commonly used in poker games and other occasions, including join requests, check-ins, buy-ins, cash-outs, and custom events.

## Features

- **Multiple Event Types**: Support for 22+ predefined event types including join requests, approvals, check-ins, buy-ins, cash transactions, and game state changes
- **Event Lifecycle Management**: Track events through various statuses (pending, approved, rejected, completed, cancelled)
- **User Associations**: Link events to initiators and target users
- **Financial Tracking**: Store amount and currency information for financial events
- **Metadata Support**: Store custom JSON data with events
- **Event Relationships**: Link related events (e.g., approval event to request event)
- **Audit Trail**: Full audit tracking with created/modified timestamps and user IDs

## Event Types

### Join & Participation Events
- `JOIN_REQUEST` - User requests to join an occasion
- `JOIN_APPROVAL` - Join request approved
- `JOIN_REJECTION` - Join request rejected
- `CHECK_IN` - User checks in to the occasion
- `CHECK_OUT` - User checks out from the occasion

### Financial Events
- `BUY_IN_REQUEST` - Request to buy in
- `BUY_IN_APPROVAL` - Buy-in approved
- `BUY_IN_REJECTION` - Buy-in rejected
- `CASH_OUT_REQUEST` - Request to cash out
- `CASH_OUT_APPROVAL` - Cash-out approved
- `CASH_OUT_REJECTION` - Cash-out rejected
- `CASH_TRANSACTION_REQUEST` - Request for cash transaction between users
- `CASH_TRANSACTION_APPROVAL` - Cash transaction approved
- `CASH_TRANSACTION_REJECTION` - Cash transaction rejected

### Game State Events
- `PLAYER_ELIMINATED` - Player eliminated from game
- `PLAYER_REJOINED` - Player rejoined the game
- `GAME_STARTED` - Game/occasion started
- `GAME_PAUSED` - Game/occasion paused
- `GAME_RESUMED` - Game/occasion resumed
- `GAME_ENDED` - Game/occasion ended

### Other Events
- `ANNOUNCEMENT` - General announcement
- `CUSTOM` - Custom event type

## Event Statuses

- `PENDING` - Event is pending action
- `APPROVED` - Event has been approved
- `REJECTED` - Event has been rejected
- `COMPLETED` - Event has been completed
- `CANCELLED` - Event has been cancelled

## API Endpoints

### Create Event
```
POST /api/v1/events
```

**Request Body:**
```json
{
  "occasionId": 123,
  "eventType": "JOIN_REQUEST",
  "status": "PENDING",
  "title": "User wants to join poker game",
  "description": "Optional description",
  "metadata": {
    "seatPreference": 5,
    "customField": "value"
  },
  "amount": 100.00,
  "currency": "USD",
  "initiatorId": 456,
  "targetUserId": 789,
  "eventTimestamp": "2025-10-13T12:00:00Z",
  "notes": "Optional notes"
}
```

### Get Events (with filtering)
```
POST /api/v1/events/get
```

**Request Body:**
```json
{
  "orgIds": [1, 2, 3],
  "limit": 50,
  "offset": 0,
  "expressions": [
    {
      "category": "\"event\".\"occasionId\"",
      "operator": "equals",
      "value": 123,
      "conditionType": "AND"
    },
    {
      "category": "\"event\".\"eventType\"",
      "operator": "equals",
      "value": "JOIN_REQUEST",
      "conditionType": "AND"
    }
  ],
  "sortModel": [
    {
      "field": "\"event\".\"createdOn\"",
      "sort": "DESC"
    }
  ]
}
```

### Get Events by Occasion
```
GET /api/v1/events/occasion/:occasionId
```

Returns all events for a specific occasion.

### Get Event by ID
```
GET /api/v1/events/:id
```

### Update Event
```
PUT /api/v1/events/:id
```

**Request Body:**
```json
{
  "status": "APPROVED",
  "title": "Updated title",
  "notes": "Additional notes"
}
```

### Process Event (Approve/Reject)
```
PUT /api/v1/events/:id/process
```

**Request Body:**
```json
{
  "status": "APPROVED",
  "notes": "Approved by admin"
}
```

This endpoint automatically sets `processedBy` and `processedTimestamp`.

### Delete Event
```
DELETE /api/v1/events/:id
```

## Database Schema

### Table: `occasion_event`

| Column | Type | Description |
|--------|------|-------------|
| id | SERIAL | Primary key |
| eventType | ENUM | Type of event |
| status | ENUM | Current status of event |
| title | VARCHAR | Optional title |
| description | TEXT | Optional description |
| metadata | JSONB | Custom JSON data |
| amount | DECIMAL(10,2) | Amount for financial events |
| currency | VARCHAR | Currency code |
| eventTimestamp | TIMESTAMPTZ | When the event occurred |
| processedTimestamp | TIMESTAMPTZ | When the event was processed |
| processedBy | INTEGER | User ID who processed the event |
| notes | TEXT | Processing notes |
| occasion_id | INTEGER | Foreign key to occasion |
| initiator_id | INTEGER | User who initiated the event |
| target_user_id | INTEGER | Target user (if applicable) |
| related_event_id | INTEGER | Related event ID |
| createdBy | INTEGER | User who created the record |
| createdOn | TIMESTAMPTZ | Creation timestamp |
| lastModifiedBy | INTEGER | Last modifier user ID |
| lastModifiedOn | TIMESTAMPTZ | Last modification timestamp |
| version | INTEGER | Optimistic locking version |

## Usage Examples

### Example 1: Player Join Request Flow

1. **Player requests to join:**
```typescript
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "JOIN_REQUEST",
  "status": "PENDING",
  "title": "John wants to join the poker game",
  "initiatorId": 456
}
```

2. **Admin approves:**
```typescript
PUT /api/v1/events/789/process
{
  "status": "APPROVED",
  "notes": "Welcome to the game!"
}
```

### Example 2: Buy-In Request

```typescript
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "BUY_IN_REQUEST",
  "status": "PENDING",
  "amount": 500.00,
  "currency": "USD",
  "initiatorId": 456,
  "metadata": {
    "paymentMethod": "cash",
    "tablePosition": 3
  }
}
```

### Example 3: Cash Transaction Between Players

```typescript
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "CASH_TRANSACTION_REQUEST",
  "amount": 50.00,
  "currency": "USD",
  "initiatorId": 456,      // Player giving money
  "targetUserId": 789,     // Player receiving money
  "description": "Loan repayment"
}
```

### Example 4: Game State Changes

```typescript
// Start game
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "GAME_STARTED",
  "status": "COMPLETED",
  "eventTimestamp": "2025-10-13T19:00:00Z"
}

// Pause game
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "GAME_PAUSED",
  "status": "COMPLETED",
  "notes": "Break time"
}
```

## Integration

The Events module is integrated at the same level as the Occasions module and can be used independently or in conjunction with occasions. All events must be associated with an occasion, and proper authorization checks ensure users can only access events for occasions they have permission to view.

## Migration

To create the database table, run:

```bash
npm run migration:run
```

The migration file `1729000000000-create-occasion-event-table.ts` will:
- Create the `occasion_event` table
- Create necessary enums for event types and statuses
- Create indexes on frequently queried columns
- Set up foreign key constraints with proper cascade rules

## Security

- All endpoints require authentication via `RoleAndOrgsGuard(Role.User)`
- Users can only access events for occasions within their organizations
- Event creation, updates, and deletions are logged with user IDs
- Optimistic locking prevents concurrent modification issues

## Future Enhancements

- Real-time event notifications via WebSockets
- Event aggregation and analytics
- Scheduled/recurring events
- Event templates
- Event attachments
