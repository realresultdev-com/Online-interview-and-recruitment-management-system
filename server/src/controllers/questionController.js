const { Op } = require('sequelize');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Question } = require('../models');

const listQuestions = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, {
    defaultLimit: 25,
    allowedSortFields: ['created_at', 'title', 'difficulty'],
  });

  const where = {};
  if (req.query.category) where.category = req.query.category;
  if (req.query.difficulty) where.difficulty = req.query.difficulty;
  if (req.query.skill_tag) where.skill_tag = { [Op.like]: `%${req.query.skill_tag.trim()}%` };
  if (req.query.search) {
    const q = `%${req.query.search.trim()}%`;
    where[Op.or] = [{ title: { [Op.like]: q } }, { description: { [Op.like]: q } }];
  }

  const { count, rows } = await Question.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const createQuestion = asyncHandler(async (req, res) => {
  const question = await Question.create({
    ...req.body,
    created_by: req.user.id,
    company_id: req.user.company_id || null,
  });
  return sendSuccess(res, { statusCode: 201, data: question, message: 'Question created' });
});

const updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findByPk(req.params.id);
  if (!question) throw new ApiError(404, 'Question not found');
  await question.update(req.body);
  return sendSuccess(res, { data: question, message: 'Question updated' });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findByPk(req.params.id);
  if (!question) throw new ApiError(404, 'Question not found');
  await question.destroy();
  return sendSuccess(res, { message: 'Question deleted' });
});

module.exports = { listQuestions, createQuestion, updateQuestion, deleteQuestion };
