module.exports = {
  pythonServiceURL: process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:8000',
  endpoints: {
    nlpExplanation: '/api/nlp/explain-field',
    ocrVerification: '/api/ocr/verify-document',
    errorPrediction: '/api/ml/predict-error',
    autoFill: '/api/ai/auto-fill'
  },
  timeout: 30000 // 30 seconds
};

