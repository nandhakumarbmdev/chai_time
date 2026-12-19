import { Router } from 'express';
import { listMenu, unlockMenu, createItem, updateItem, deleteItem } from '../controllers/menuController.js';
import { requireMenuPassword } from '../middleware/menuPassword.js';

const router = Router();

router.get('/', listMenu);
router.post('/unlock', requireMenuPassword, unlockMenu);
router.post('/', requireMenuPassword, createItem);
router.patch('/:id', requireMenuPassword, updateItem);
router.delete('/:id', requireMenuPassword, deleteItem);

export default router;
