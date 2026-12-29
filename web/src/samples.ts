// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah. Every system, team and supplier here is invented.
import type { Answers, SaveRequest } from './types';

const inTheEu: Answers = {
  outside: ['none'],
  banned: ['none'],
  biometrics: ['none'],
  annex3: ['none'],
  product: ['no'],
  interacts: ['no'],
  generates: ['none'],
};

const inIndia: Answers = {
  personal: ['yes'],
  'data-exempt': ['none'],
  'data-role': ['decides'],
  basis: ['consent'],
  children: ['no'],
  significant: ['no'],
};

const sample = (details: Omit<SaveRequest['details'], 'answers'>, answers: Answers): SaveRequest => ({
  basedOn: 0,
  details: { ...details, answers: { what: ['system'], ...answers } },
});

export const samples: SaveRequest[] = [
  sample(
    {
      name: 'CV screening',
      owner: 'People team',
      purpose: 'Ranks applicants for open jobs. A recruiter reads the ten highest first.',
      supplier: 'Larkfield Talent Software',
      status: 'in-use',
    },
    {
      ...inTheEu,
      ...inIndia,
      market: ['eu', 'india'],
      release: ['before-aug-2026'],
      role: ['deployer'],
      annex3: ['recruitment'],
      profiling: ['yes'],
      body: ['private'],
      workplace: ['no'],
      decides: ['yes'],
    },
  ),
  sample(
    {
      name: 'Support chatbot',
      owner: 'Customer care',
      purpose: 'Answers questions about orders and returns, and hands over to a person on request.',
      supplier: '',
      status: 'in-use',
    },
    {
      ...inTheEu,
      ...inIndia,
      market: ['eu', 'india'],
      release: ['after-aug-2026'],
      role: ['provider', 'deployer'],
      based: ['abroad'],
      interacts: ['yes'],
      generates: ['text'],
      editing: ['no'],
      'public-text': ['no'],
    },
  ),
  sample(
    {
      name: 'Loan scoring model',
      owner: 'Consumer credit',
      purpose: 'Estimates the chance that a person repays a small loan. Low scores go to a credit officer.',
      supplier: '',
      status: 'planned',
    },
    {
      ...inTheEu,
      market: ['eu'],
      release: ['not-yet'],
      role: ['provider', 'deployer'],
      based: ['inside'],
      annex3: ['credit'],
      profiling: ['yes'],
      body: ['private'],
      workplace: ['no'],
      decides: ['yes'],
    },
  ),
  sample(
    {
      name: 'Meeting mood meter',
      owner: 'Office services',
      purpose: 'Would rate how engaged each employee looks on video calls.',
      supplier: 'Brightroom Analytics',
      status: 'planned',
    },
    {
      ...inTheEu,
      market: ['eu'],
      release: ['before-aug-2026'],
      role: ['deployer'],
      banned: ['emotion-work'],
      'emotion-exception': ['no'],
      biometrics: ['emotion'],
      profiling: ['yes'],
      body: ['private'],
      workplace: ['yes'],
      decides: ['no'],
    },
  ),
  sample(
    {
      name: 'Exam marking aid',
      owner: 'Training academy',
      purpose: 'Suggests marks for short written answers in staff courses.',
      supplier: 'Quillmark',
      status: 'in-use',
    },
    {
      ...inTheEu,
      market: ['eu'],
      release: ['unsure'],
      role: ['deployer'],
      annex3: ['education'],
      profiling: ['no'],
      influence: ['unsure'],
      narrow: ['prepare'],
      body: ['private'],
      workplace: ['yes'],
      decides: ['yes'],
      generates: ['text'],
      'public-text': ['no'],
    },
  ),
];
