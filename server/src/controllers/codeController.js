const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { executeCode } = require('../services/codeExecutionService');

const runCode = asyncHandler(async (req, res) => {
  const { language, code, stdin } = req.body;
  const result = await executeCode({ language, code, stdin });
  return sendSuccess(res, { data: result, message: 'Execution finished' });
});

module.exports = { runCode };
