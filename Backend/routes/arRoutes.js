const express = require('express');
const router = express.Router();
const arController = require('../controllers/ArController');

router.post('/mappings', arController.createMapping);
router.get('/mappings/:userId', arController.getMappings);
router.put('/mappings/:id', arController.updateMapping);
router.delete('/mappings/:id', arController.deleteMapping);

module.exports = router;
