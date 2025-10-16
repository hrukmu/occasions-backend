# Events Module - Quick Reference Card

## 🎯 Common Use Cases

### 1. Player Joins a Poker Game

```typescript
// Step 1: Player requests to join
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "JOIN_REQUEST",
  "status": "PENDING",
  "initiatorId": 456,
  "title": "Player wants to join poker game"
}
// Returns: { id: 1, ... }

// Step 2: Host approves
PUT /api/v1/events/1/process
{
  "status": "APPROVED",
  "notes": "Welcome!"
}
```

### 2. Player Buys In

```typescript
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "BUY_IN_REQUEST",
  "amount": 500.00,
  "currency": "USD",
  "initiatorId": 456,
  "status": "COMPLETED",
  "metadata": {
    "paymentMethod": "cash",
    "chips": 50000
  }
}
```

### 3. Player Cashes Out

```typescript
// Request cash out
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "CASH_OUT_REQUEST",
  "amount": 750.00,
  "currency": "USD",
  "initiatorId": 456,
  "status": "PENDING",
  "metadata": {
    "remainingChips": 75000
  }
}

// Approve cash out
PUT /api/v1/events/{id}/process
{
  "status": "APPROVED"
}
```

### 4. Player-to-Player Cash Transaction

```typescript
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "CASH_TRANSACTION_REQUEST",
  "amount": 100.00,
  "currency": "USD",
  "initiatorId": 456,      // Sender
  "targetUserId": 789,     // Receiver
  "description": "Loan repayment",
  "status": "PENDING"
}
```

### 5. Check In to Game

```typescript
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "CHECK_IN",
  "initiatorId": 456,
  "status": "COMPLETED",
  "eventTimestamp": "2025-10-13T19:00:00Z"
}
```

### 6. Game State Management

```typescript
// Start game
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "GAME_STARTED",
  "status": "COMPLETED",
  "title": "Friday Night Poker Begins!"
}

// Pause game
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "GAME_PAUSED",
  "status": "COMPLETED",
  "notes": "Dinner break"
}

// Resume game
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "GAME_RESUMED",
  "status": "COMPLETED"
}

// End game
POST /api/v1/events
{
  "occasionId": 123,
  "eventType": "GAME_ENDED",
  "status": "COMPLETED",
  "metadata": {
    "duration": "4 hours",
    "winner": "Player 3"
  }
}
```

### 7. Query Events

```typescript
// Get all events for an occasion
GET /api/v1/events/occasion/123

// Get pending requests only
POST /api/v1/events/get
{
  "orgIds": [1],
  "expressions": [
    {
      "category": "\"event\".\"occasionId\"",
      "operator": "equals",
      "value": 123,
      "conditionType": "AND"
    },
    {
      "category": "\"event\".status",
      "operator": "equals",
      "value": "PENDING",
      "conditionType": "AND"
    }
  ],
  "sortModel": [
    { "field": "\"event\".\"createdOn\"", "sort": "DESC" }
  ]
}

// Get all buy-in events
POST /api/v1/events/get
{
  "orgIds": [1],
  "expressions": [
    {
      "category": "\"event\".\"eventType\"",
      "operator": "equals",
      "value": "BUY_IN_REQUEST",
      "conditionType": "AND"
    }
  ]
}
```

## 📋 Event Type Quick Reference

| Event Type | Use Case | Common Status |
|------------|----------|---------------|
| `JOIN_REQUEST` | Player wants to join | PENDING → APPROVED/REJECTED |
| `CHECK_IN` | Player arrives | COMPLETED |
| `CHECK_OUT` | Player leaves | COMPLETED |
| `BUY_IN_REQUEST` | Player buys chips | PENDING → APPROVED/COMPLETED |
| `CASH_OUT_REQUEST` | Player cashes out | PENDING → APPROVED/COMPLETED |
| `CASH_TRANSACTION_REQUEST` | P2P money transfer | PENDING → APPROVED/REJECTED |
| `PLAYER_ELIMINATED` | Player out of game | COMPLETED |
| `PLAYER_REJOINED` | Player re-enters | COMPLETED |
| `GAME_STARTED` | Game begins | COMPLETED |
| `GAME_PAUSED` | Game paused | COMPLETED |
| `GAME_RESUMED` | Game continues | COMPLETED |
| `GAME_ENDED` | Game finished | COMPLETED |
| `ANNOUNCEMENT` | General message | COMPLETED |
| `CUSTOM` | Custom event | Any |

## 🔍 Status Flow Examples

### Approval Flow
```
PENDING → processEvent(APPROVED) → APPROVED
PENDING → processEvent(REJECTED) → REJECTED
```

### Immediate Flow
```
COMPLETED (created directly)
```

### Cancellation Flow
```
PENDING → update(CANCELLED) → CANCELLED
```

## 💡 Tips

1. **Use metadata** for custom fields specific to your use case
2. **Link related events** using `relatedEventId` (e.g., link approval to request)
3. **Set eventTimestamp** for events that happened at specific times
4. **Use processEvent endpoint** for approvals to auto-set processedBy and processedTimestamp
5. **Query by occasion** to get a complete event history for a game

## 🔒 Security Notes

- All endpoints require authentication
- Users can only access events for occasions in their organizations
- Event creation automatically sets `createdBy` from authenticated user
- Processing events automatically sets `processedBy` from authenticated user

## 📊 Common Queries

```typescript
// Get all financial events for an occasion
expressions: [
  { category: "\"event\".\"occasionId\"", operator: "equals", value: 123 },
  { 
    category: "\"event\".\"eventType\"", 
    operator: "in", 
    value: ["BUY_IN_REQUEST", "CASH_OUT_REQUEST", "CASH_TRANSACTION_REQUEST"],
    conditionType: "AND"
  }
]

// Get events by initiator
expressions: [
  { category: "\"event\".\"initiatorId\"", operator: "equals", value: 456 }
]

// Get events in date range
expressions: [
  { category: "\"event\".\"eventTimestamp\"", operator: "greaterThanOrEqual", value: "2025-10-01" },
  { category: "\"event\".\"eventTimestamp\"", operator: "lessThanOrEqual", value: "2025-10-31", conditionType: "AND" }
]
```
