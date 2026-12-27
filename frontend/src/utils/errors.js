// Backend errors look like { error: string, details?: [{field, message}] }.
// This normalizes any thrown error (axios or otherwise) into one string.
export function getErrorMessage(err) {
  const data = err?.response?.data;
  if (data?.details?.length) {
    return data.details.map((d) => d.message).join(', ');
  }
  if (data?.error) return data.error;
  if (err?.message) return err.message;
  return 'Something went wrong. Please try again.';
}
