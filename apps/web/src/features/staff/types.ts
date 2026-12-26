export type Agent = {
  id: string;
  name: string;
  email: string;
  role: "AGENT";
  active: boolean;
  createdAt: string;
};

export type AgentListParams = {
  page: number;
  limit: number;
  search?: string;
  active?: boolean;
};

export type CreateAgentInput = {
  name: string;
  email: string;
  password: string;
};

export type DisableAgentResult = {
  id: string;
  active: false;
};
