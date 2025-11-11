# Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- Algolia account with API credentials

## Setup (First Time Only)

### Install All Dependencies (From Root)

```bash
npm run install:all
```

This will install dependencies for the root, server, and client automatically.

## Running the Application

### Option 1: Run Both (Single Command - Recommended)

From the root directory:

```bash
npm run dev
```

This starts both the server (port 3001) and client (port 5173) with colored output.

**Open Browser**: Navigate to http://localhost:5173

### Option 2: Run Separately (Two Terminals)

**Terminal 1 - Backend Server:**
```bash
npm run dev:server
```
Server will start on http://localhost:3001

**Terminal 2 - Frontend:**
```bash
npm run dev:client
```
Frontend will start on http://localhost:5173

### Option 3: Production Build

**Build both applications (from root):**
```bash
npm run build
```

**Run production builds (from root):**
```bash
npm start
```

This will start both the production server and client preview.

## Using the Application

1. **Open Browser**: Navigate to http://localhost:5173

2. **Connect to Algolia**:
   - Enter your Application ID
   - Enter your API Key (needs search + analytics permissions)
   - Enter your Index Name
   - Click "Connect to Algolia"

3. **Configure Simulation**:
   - Select facets to use for browsing (e.g., categories, brand)
   - Set conversion rate (default: 15%)
   - Set concurrent sessions (default: 10)
   - Set total users (default: 50)
   - Set events per session range (default: 5-15)

4. **Start Simulation**:
   - Click "Start Simulation"
   - Watch events appear in real-time
   - Monitor active sessions and total events

5. **View Events**:
   - Filter by event type (View, Click, Conversion)
   - Filter by specific session
   - See full event details

## Example Algolia Credentials

For testing, you can use any Algolia index you have access to. The simulator works best with:
- Ecommerce product indices
- Indices with facets like `categories`, `brand`, `type`, `collection`
- Indices with at least 100+ records

## Troubleshooting

### Can't connect to Algolia
- Verify API key has correct permissions (search, analytics)
- Check index name is spelled correctly
- Ensure index exists and has records

### No events appearing
- Check that facets are selected
- Verify WebSocket connection in browser console
- Ensure server is running on port 3001

### Events not showing in Algolia dashboard
- Events may take 5-10 minutes to appear in Algolia dashboard
- Verify API key has analytics permissions
- Check Algolia Events Debugger

## Next Steps

- Check [README.md](README.md) for full documentation
- Customize conversion rates for your use case
- Experiment with different facet combinations
- Monitor Algolia Dashboard for Dynamic Reranking changes

## Support

For issues:
- Check browser console for errors
- Check server terminal for errors
- Review [README.md](README.md) troubleshooting section
