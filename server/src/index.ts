import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { EventSimulator } from './simulator';
import type { SimulatorConfig, EventData, SimulationStatus } from './types';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

const simulator = new EventSimulator();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Test Algolia connection and get facets
app.post('/api/connect', async (req, res) => {
  try {
    const { appId, apiKey, indexName } = req.body;

    const config: SimulatorConfig = {
      algolia: { appId, apiKey, indexName },
      selectedFacets: [],
      conversionRate: 0.1,
      sessionCount: 10,
      usersPerSimulation: 50,
      totalEvents: 1000,
      eventsPerSession: { min: 5, max: 15 },
    };

    const connected = await simulator.initialize(config);

    if (!connected) {
      return res.status(400).json({ error: 'Failed to connect to Algolia' });
    }

    const facets = await simulator.getFacets();
    const enableReRanking = await simulator.checkReRankingEnabled();

    res.json({
      success: true,
      facets,
      enableReRanking,
    });
  } catch (error: any) {
    console.error('Connection error:', error);
    res.status(500).json({ error: error.message || 'Failed to connect' });
  }
});

// Start simulation
app.post('/api/simulate', async (req, res) => {
  try {
    const config: SimulatorConfig = req.body;

    const initialized = await simulator.initialize(config);

    if (!initialized) {
      return res.status(400).json({ error: 'Failed to initialize simulator' });
    }

    // Set up callbacks for real-time updates
    simulator.setEventCallback((event: EventData) => {
      io.emit('event', event);
    });

    simulator.setStatusCallback((status: SimulationStatus) => {
      io.emit('status', status);
    });

    // Start simulation in background
    simulator.start().catch((error) => {
      console.error('Simulation error:', error);
      io.emit('error', { message: error.message });
    });

    res.json({
      success: true,
      message: 'Simulation started',
    });
  } catch (error: any) {
    console.error('Simulation start error:', error);
    res.status(500).json({ error: error.message || 'Failed to start simulation' });
  }
});

// Stop simulation
app.post('/api/stop', (req, res) => {
  try {
    simulator.stop();
    res.json({ success: true, message: 'Simulation stopped' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get simulation status
app.get('/api/status', (req, res) => {
  const status = simulator.getStatus();
  res.json(status);
});

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server ready for connections`);
});
