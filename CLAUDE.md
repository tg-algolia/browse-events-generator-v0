# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Algolia Browse Events Simulator** - A full-stack web application that generates realistic browse events for Algolia's Dynamic Reranking feature. Built with React + Node.js + TypeScript.

## Architecture

### Frontend (client/)
- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS v4 with PostCSS
- **Real-time**: Socket.IO client
- **Components**:
  - `ConfigPanel.tsx` - Algolia connection and simulation configuration
  - `EventMonitor.tsx` - Real-time event display with filtering
  - `StatusBar.tsx` - Simulation statistics dashboard

### Backend (server/)
- **Runtime**: Node.js with TypeScript
- **Framework**: Express
- **Real-time**: Socket.IO server
- **Services**:
  - `algoliaService.ts` - Algolia Search API integration
  - `insightsService.ts` - Algolia Insights API for event sending
  - `simulator.ts` - Event simulation engine with session management

## Key Commands (from root)

```bash
# Install all dependencies
npm run install:all

# Development (runs both server + client)
npm run dev

# Run server only
npm run dev:server

# Run client only
npm run dev:client

# Build both
npm run build

# Start production
npm start
```

## Development Workflow

1. Server runs on port 3001 (Express + Socket.IO)
2. Client runs on port 5173 (Vite dev server)
3. WebSocket connection for real-time event streaming
4. Both can be run with single `npm run dev` command using concurrently

## Event Simulation Logic

The simulator creates realistic B2C ecommerce user sessions:

1. **Browse Phase**: View items in selected categories (using facet filters)
2. **Engagement Phase**: Click on products of interest
3. **Conversion Phase**: Add to cart / purchase (based on conversion rate)
4. **Abandonment**: Sessions without conversion (inverse of conversion rate)

### Event Types
- `view` - "Hits Viewed" (viewedObjectIDs)
- `click` - "Product Clicked" (clickedObjectIDs)
- `conversion` - "Product Added to Cart" or "Product Purchased" (convertedObjectIDs)

### Realism Features
- Random delays between actions (500ms - 8s)
- Decreasing funnel: more views than clicks, more clicks than conversions
- Unique anonymous user tokens per session
- Actual objectIDs from connected Algolia index
- Facet-based browsing (no search queries)

## Configuration

### Algolia Connection
- AppID, API Key, and Index Name configured via UI
- API key needs search + analytics permissions
- Facets are fetched dynamically from the index

### Simulation Parameters
- **Conversion Rate**: 0-100% (default 15%)
- **Concurrent Sessions**: 1-20 (default 10)
- **Total Users**: 1-500 (default 50)
- **Events Per Session**: min-max range (default 5-15)

## Important Notes

- Uses Algolia SDK v5 (algoliasearch package)
- Uses search-insights library for Insights API
- TailwindCSS v4 requires @tailwindcss/postcss plugin
- TypeScript strict mode enabled
- All events sent in real-time to Algolia Insights API

## Future Deployment

The application is structured for easy deployment:
- Server can be deployed to any Node.js host (Heroku, Render, Railway, etc.)
- Client can be built and deployed as static files (Vercel, Netlify, etc.)
- Environment variables can be added for production configuration
- CORS is configured for localhost development

## Troubleshooting

- If ports are in use, change in server/src/index.ts and client/src/api.ts
- WebSocket issues: Check CORS settings in server/src/index.ts
- Build errors: Ensure @tailwindcss/postcss is installed in client
- Type errors: Run `npm run build` in both server and client to verify

## Reference Documents

- [START.md](START.md) - Quickest way to get started
- [QUICKSTART.md](QUICKSTART.md) - Step-by-step guide
- [README.md](README.md) - Full documentation with examples
