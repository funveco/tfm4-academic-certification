import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { certificateRouter } from './routes/certificates';
import issuersRouter from './routes/issuers';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/certificates', certificateRouter);
app.use('/api/issuers', issuersRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', chainId: 31337, network: 'anvil-local' });
});

app.listen(PORT, () => {
  console.log(`x402 backend running on http://localhost:${PORT}`);
});
