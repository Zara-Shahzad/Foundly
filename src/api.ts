
const API_BASE_URL = "http://127.0.0.1:8000";

export type User = {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  student_id?: string | null;
  program?: string | null;
  residence?: string | null;
};

export type AuthResponse = {
  message: string;
  access_token: string;
  token_type: string;
  user: User;
};

export type BackendReport = {
  id: number;
  user_id: number;
  report_type: "lost" | "found";
  item_name: string;
  category: string;
  color: string;
  brand: string;
  description: string;
  location: string;
  item_date: string;
  image_path: string | null;
  status: string;
  created_at: string;
};

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || data.message || "Something went wrong");
  }

  return data as T;
}

export async function registerUser(
  full_name: string,
  email: string,
  password: string,
) {
  return request<{ message: string; user: User }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ full_name, email, password }),
  });
}

export async function loginUser(email: string, password: string) {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function getCurrentUser(token: string) {
  return request<{ message: string; user: User }>("/auth/me", {}, token);
}

export async function createReport(
  reportType: "lost" | "found",
  report: {
    item_name: string;
    category: string;
    color: string;
    brand: string;
    description: string;
    location: string;
    item_date: string;
    image?: File | null;
  },
  token: string,
) {
  const formData = new FormData();

  formData.append("item_name", report.item_name);
  formData.append("category", report.category);
  formData.append("color", report.color);
  formData.append("brand", report.brand);
  formData.append("description", report.description);
  formData.append("location", report.location);
  formData.append("item_date", report.item_date);

  if (report.image) {
    formData.append("image", report.image);
  }

  return request<{ message: string; report: BackendReport }>(
    `/reports/${reportType}`,
    {
      method: "POST",
      body: formData,
    },
    token,
  );
}

export async function getMyReports(token: string) {
  return request<{ reports: BackendReport[] }>("/reports/my", {}, token);
}

export async function deleteReport(reportId: number, token: string) {
  return request<{ message: string }>(
    `/reports/${reportId}`,
    { method: "DELETE" },
    token,
  );
}

// Update logged-in user's profile
export async function updateProfile(
  profile: {
    full_name: string;
    phone: string;
    student_id: string;
    program: string;
    residence: string;
  },
  token: string,
) {
  return request<{ message: string; user: User }>(
    "/auth/profile",
    {
      method: "PUT",
      body: JSON.stringify(profile),
    },
    token,
  );
}

export type ScanMatch = {
  id: number;
  report_type: "lost" | "found";
  item_name: string;
  category: string;
  color: string;
  brand: string;
  description: string;
  location: string;
  match_score: number;
};

export type ScanResponse = {
  message: string;
  extracted: {
    item_name: string;
    category: string;
    color: string;
    brand: string;
    description: string;
  };
  matches: ScanMatch[];
};

export async function scanItemImage(
  reportType: "lost" | "found",
  image: File,
  token: string,
) {
  const formData = new FormData();

  formData.append("report_type", reportType);
  formData.append("image", image);

  return request<ScanResponse>(
    "/scanner/scan",
    {
      method: "POST",
      body: formData,
    },
    token,
  );
}

export async function rescanLostReport(
  reportId: number,
  token: string,
) {
  return request<ScanResponse>(
    `/scanner/rescan/${reportId}`,
    {
      method: "POST",
    },
    token,
  );
}
