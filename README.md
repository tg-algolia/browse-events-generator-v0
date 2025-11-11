# Algolia Browse Events Simulator

A powerful web application to simulate realistic browse events for Algolia's Dynamic Reranking. Generate authentic user sessions with views, clicks, and conversions to train and test your reranking algorithms.

## Features

- **Real-time Event Generation**: Simulate 50+ concurrent user sessions with realistic browse patterns
- **Configurable Facets**: Select any facets from your Algolia index to generate category-based browsing
- **Conversion Funnel**: Realistic B2C ecommerce funnel with configurable conversion rates
  - Browse Category → View Items → Click Products → Add to Cart → Purchase
- **Live Event Monitoring**: Real-time dashboard showing all generated events by session
- **WebSocket Integration**: Instant updates as events are sent to Algolia Insights API
- **Session-based Tracking**: Each simulated user has a unique token and session ID

## Architecture

- **Frontend**: React + TypeScript + TailwindCSS + Vite
- **Backend**: Node.js + Express + TypeScript + Socket.IO
- **APIs**: Algolia Search API + Algolia Insights API

## Prerequisites

- Node.js 18+ and npm
- Algolia account with:
  - Application ID
  - API Key (with search and analytics permissions)
  - Index name with populated data

## Installation

### 1. Install Dependencies

From the root directory:

```bash
npm run install:all
```

This installs dependencies for the root, server, and client.

### 2. Start the Development Servers

**Option A - Run Both (Single Command):**
```bash
npm run dev
```

**Option B - Run Separately:**
```bash
# Terminal 1 - Backend
npm run dev:server

# Terminal 2 - Frontend
npm run dev:client
```

The server will start on `http://localhost:3001` and the client on `http://localhost:5173`

## Usage

### 1. Connect to Algolia

1. Open `http://localhost:5173` in your browser
2. Enter your Algolia credentials:
   - **Application ID**: Your Algolia app ID
   - **API Key**: Search API key (must have search and analytics permissions)
   - **Index Name**: Name of your index (e.g., `ecommerce_ns_prod`)
3. Click **Connect to Algolia**

The app will fetch all available facets from your index.

### 2. Configure Simulation

**Select Facets:**
- Choose one or more facets for category-based browsing
- Example: `categories.lvl0`, `brand`, `type`, etc.
- The simulator will use actual values from your index

**Set Parameters:**
- **Conversion Rate** (0-100%): Percentage of sessions that result in conversions
- **Concurrent Sessions** (1-20): Number of simultaneous active sessions
- **Total Users** (1-500): Total number of user sessions to simulate
- **Min/Max Events** (1-50): Range of events per user session

### 3. Run Simulation

1. Click **Start Simulation**
2. Watch events appear in real-time in the Event Monitor
3. Monitor simulation status:
   - Total events generated
   - Active concurrent sessions
   - Running/Idle status

### 4. Analyze Events

**Event Monitor Features:**
- Filter by event type (View, Click, Conversion)
- Filter by specific session
- View complete event details:
  - User token
  - Object IDs
  - Facet filters
  - Timestamps

## Event Types

The simulator generates the following Algolia Insights events:

### View Events
- **Event Name**: "Hits Viewed"
- **Behavior**: Users view multiple items in a category (~60% of session events)
- **API Method**: `viewedObjectIDs`

### Click Events
- **Event Name**: "Product Clicked"
- **Behavior**: Users click on interesting products (~30% of session events)
- **API Method**: `clickedObjectIDs`

### Conversion Events
- **Event Name**: "Product Added to Cart"
- **Behavior**: Users add products to cart (based on conversion rate)
- **API Method**: `convertedObjectIDs`

### Purchase Events
- **Event Name**: "Product Purchased"
- **Behavior**: ~30% of conversions result in purchases
- **API Method**: `convertedObjectIDs`

## Simulation Logic

Each simulated user session follows this pattern:

1. **Browse Phase**: User views items in selected facet categories
2. **Engagement Phase**: User clicks on specific products (with delays)
3. **Conversion Phase** (if converting):
   - Add products to cart
   - Some sessions proceed to purchase
4. **Abandoned Phase** (if not converting):
   - Session ends after viewing/clicking

**Realistic Behaviors:**
- Random delays between events (500ms - 8s)
- Users view more items than they click
- Users click more items than they convert
- Not all add-to-cart events result in purchases
- Each session uses facet filters (category browsing)

## Configuration Details

### Conversion Rate
Controls what percentage of users complete conversions:
- **0%**: All users abandon (views and clicks only)
- **15%**: Typical ecommerce rate (~15% add to cart)
- **100%**: All users convert

### Session Count
Number of concurrent sessions running at once:
- **Low (1-5)**: Easier to monitor individual sessions
- **Medium (10)**: Recommended for realistic load
- **High (15-20)**: Stress testing

### Total Users
Total number of simulated user sessions:
- **Small (10-50)**: Quick tests
- **Medium (50-200)**: Generate meaningful data
- **Large (200-500)**: Populate reranking algorithms

### Events Per Session
Controls session length and engagement:
- **Min 5, Max 15**: Typical browse session
- **Min 10, Max 30**: Engaged users
- **Min 1, Max 5**: Quick bounces

## Use Cases

### 1. Train Dynamic Reranking
Generate thousands of events across different categories to provide initial training data for Algolia's Dynamic Reranking.

### 2. Test Category Performance
Select specific category facets to simulate traffic and test how reranking affects those collections.

### 3. A/B Testing Preparation
Generate baseline event data before implementing changes to merchandising rules.

### 4. Demo Environment Setup
Quickly populate a demo instance with realistic event data.

## Troubleshooting

### Connection Issues
- Verify API key has search and analytics permissions
- Check that index name is correct and contains data
- Ensure server is running on port 3001

### No Events Appearing
- Check browser console for WebSocket connection errors
- Verify facets have been selected
- Ensure index has records matching selected facet filters

### Slow Event Generation
- Reduce concurrent sessions
- Check Algolia API rate limits
- Reduce total users for faster completion

## API Endpoints

### Backend Server (Port 3001)

- `GET /health` - Health check
- `POST /api/connect` - Test Algolia connection and fetch facets
- `POST /api/simulate` - Start simulation
- `POST /api/stop` - Stop running simulation
- `GET /api/status` - Get current simulation status

### WebSocket Events

- `event` - Real-time event data
- `status` - Simulation status updates
- `error` - Error notifications

## Project Structure

```
browseEventsGen_v0/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── ConfigPanel.tsx
│   │   │   ├── EventMonitor.tsx
│   │   │   └── StatusBar.tsx
│   │   ├── App.tsx         # Main app component
│   │   ├── api.ts          # API client
│   │   └── types.ts        # TypeScript types
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── algoliaService.ts    # Algolia API wrapper
│   │   ├── insightsService.ts   # Insights API wrapper
│   │   ├── simulator.ts         # Event simulation engine
│   │   ├── index.ts            # Express server
│   │   └── types.ts            # TypeScript types
│   └── package.json
└── README.md
```

## Development

### Build for Production

**Backend:**
```bash
cd server
npm run build
npm start
```

**Frontend:**
```bash
cd client
npm run build
npm run preview
```

## Notes

- All user tokens follow format: `anonymous-{uuid}`
- Sessions are independent and don't interfere with each other
- Events are sent in real-time to Algolia Insights API
- The simulator uses actual product objectIDs from your index
- Facet filters ensure events are relevant to specific categories

## Support

For issues related to:
- **Algolia API**: Check [Algolia Documentation](https://www.algolia.com/doc/)
- **Dynamic Reranking**: See [Dynamic Reranking Guide](https://www.algolia.com/doc/guides/algolia-ai/dynamic-reranking/)
- **Insights API**: See [Insights API Reference](https://www.algolia.com/doc/rest-api/insights/)

## License

MIT
