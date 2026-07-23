const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const { aiLimiter } = require('../middlewares/rateLimit.middleware');
const mockController = require('../controllers/mock.controller');

const mockRouter = express.Router();

mockRouter.post('/start', authMiddleware, aiLimiter, mockController.startMockSessionController);
mockRouter.post('/:sessionId/answer', authMiddleware, aiLimiter, mockController.submitAnswerController);
mockRouter.post('/:sessionId/finish', authMiddleware, aiLimiter, mockController.finishMockSessionController);
mockRouter.get('/', authMiddleware, mockController.listMockSessionsController);
mockRouter.get('/:sessionId', authMiddleware, mockController.getMockSessionController);

module.exports = mockRouter;
