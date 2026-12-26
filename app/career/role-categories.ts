export function roleCategory(role: string): string {
  if (role === "Talent Buyer / Marketing Manager" || role === "Marketing Manager") {
    return "Talent Buying / Marketing";
  }

  if (role === "Bartender / Signage" || role === "Bartender (Nike Suite)") {
    return "Bartender";
  }

  if (role === "Staffing" || role === "Staffing Manager") {
    return "Staffing / Staffing Management";
  }

  return role;
}
