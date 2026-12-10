const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const KNOWN_TECH_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Next.js', 'Node.js', 'Express.js',
  'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot', 'C++', 'C#', '.NET',
  'Go', 'Rust', 'PHP', 'Laravel', 'Ruby', 'Rails', 'MySQL', 'PostgreSQL', 'MongoDB',
  'Redis', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD',
  'GraphQL', 'REST API', 'Tailwind CSS', 'HTML', 'CSS', 'Git', 'Linux', 'System Design',
  'Microservices', 'Jest', 'Playwright', 'Machine Learning', 'TensorFlow', 'PyTorch',
];

/**
 * Extracts raw text from PDF or DOCX resume buffers and performs
 * deterministic keyword-based skill matching against known + DB skill lists.
 */
async function extractResumeText(filePath, mimeType) {
  const buffer = fs.readFileSync(filePath);

  if (mimeType === 'application/pdf') {
    const data = await pdfParse(buffer);
    return (data.text || '').trim();
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    filePath.toLowerCase().endsWith('.docx')
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || '').trim();
  }

  return '';
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractSkillsFromText(text, dbSkillNames = []) {
  if (!text) return [];
  const dictionary = Array.from(new Set([...KNOWN_TECH_SKILLS, ...dbSkillNames]));
  const matched = [];

  for (const skill of dictionary) {
    // Match whole token boundaries while allowing symbols like C++, C#, Node.js
    const pattern = new RegExp(`(^|[^a-zA-Z0-9_])${escapeRegExp(skill)}([^a-zA-Z0-9_]|$)`, 'i');
    if (pattern.test(text)) {
      matched.push(skill);
    }
  }

  return matched;
}

module.exports = { extractResumeText, extractSkillsFromText, KNOWN_TECH_SKILLS };
