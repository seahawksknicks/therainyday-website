// AI Operating Model shown on the dashboard Structure tab.
// Add a role by appending to `nodes` and placing its id in the matching layer.
// Layers render top to bottom. A layer with two ids sits side by side.

export const STRUCTURE = {
  heading: 'AI Operating Model',
  intro:
    'How product direction, engineering, technical oversight, and review work together across Rainy Day Company products.',
  categories: [
    { id: 'human', label: 'Human Leadership' },
    { id: 'agent', label: 'AI Agents' },
    { id: 'infra', label: 'Communication Infrastructure' },
    { id: 'reviewer', label: 'Delegated Reviewers' },
  ],
  nodes: [
    {
      id: 'greg',
      name: 'Greg',
      role: 'CEO / Product Owner',
      summary: 'Product vision, business strategy, feature requests and priorities.',
      category: 'human',
    },
    {
      id: 'stefon',
      name: 'Stefon',
      role: 'Engineering Lead',
      summary:
        'Primary point of contact for product development, feature requests, implementation, testing and bug fixes.',
      category: 'agent',
    },
    {
      id: 'chatgpt',
      name: 'ChatGPT',
      role: 'CTO',
      summary:
        'Independent technical oversight, architecture, code quality, security and engineering standards.',
      category: 'agent',
    },
    {
      id: 'github',
      name: 'GitHub',
      role: 'Communication Hub',
      summary:
        'Shared coordination, technical discussions, review requests and engineering decisions.',
      category: 'infra',
    },
    {
      id: 'dot',
      name: 'Dot',
      role: 'CTO Support',
      summary:
        'GitHub monitoring, triage, coordination and autonomous delegation of technical reviews.',
      category: 'agent',
    },
    {
      id: 'sol',
      name: 'Sol',
      role: 'Technical Reviewer',
      summary: 'Routine technical reviews.',
      category: 'reviewer',
    },
    {
      id: 'astra',
      name: 'Astra',
      role: 'Advanced Technical Reviewer',
      summary:
        'Complex architecture, security, data integrity and high-risk technical reviews.',
      category: 'reviewer',
    },
  ],
  layers: [
    { id: 'leadership', nodes: ['greg'] },
    { id: 'leads', nodes: ['stefon', 'chatgpt'], between: 'both' },
    { id: 'hub', nodes: ['github'] },
    { id: 'support', nodes: ['dot'] },
    { id: 'reviewers', nodes: ['sol', 'astra'] },
  ],
  // Drawn between consecutive layers, and between paired nodes in a layer.
  connections: [
    { from: 'greg', to: 'stefon', dir: 'down' },
    { from: 'greg', to: 'chatgpt', dir: 'down' },
    { from: 'stefon', to: 'chatgpt', dir: 'both' },
    { from: 'stefon', to: 'github', dir: 'down' },
    { from: 'chatgpt', to: 'github', dir: 'down' },
    { from: 'github', to: 'dot', dir: 'both' },
    { from: 'dot', to: 'sol', dir: 'down' },
    { from: 'dot', to: 'astra', dir: 'down' },
  ],
  principles: [
    'Greg continues to communicate directly with Stefon for product development and feature requests.',
    'ChatGPT is not a gatekeeper between Greg and Stefon.',
    'Stefon and ChatGPT coordinate independently through GitHub, minimizing Greg’s involvement in routine technical discussions.',
    'Dot has standing authorization to delegate reviews to Sol or Astra when supported.',
    'Dot’s scheduled GitHub monitoring runs on its default model.',
    'ChatGPT retains the CTO role; Dot supports that function.',
    'Technical reviews must accurately identify the model that performed them.',
    'This structure applies across all Rainy Day Company products, including Libations and Pour Decisions.',
  ],
};
