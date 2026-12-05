
import express from 'express';

const app = express();

app.disable('x-powered-by');
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Course Registration API is running'
  });
});

const PORT = 3000;

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running at http://127.0.0.1:${PORT}`);
});
