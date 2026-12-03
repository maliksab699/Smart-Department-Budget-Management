/**
 * Category Routes
 */

const express = require('express');
const router = express.Router();
const categoryModel = require('../models/categoryModel');
const { authenticateUser } = require('../middleware/auth');
const { successResponse } = require('../utils/response');

router.use(authenticateUser);

router.get('/', (req, res, next) => {
  try {
    const categories = categoryModel.getAll();
    return successResponse(res, categories, 'Categories retrieved');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
