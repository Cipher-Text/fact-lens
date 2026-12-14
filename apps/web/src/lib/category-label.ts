/**
 * The heading for a section. The API's name wins; the dictionary names the
 * mock sections; a key with neither is shown as it is (ADR-084).
 */
export function categoryLabel(
  names: Readonly<Record<string, string>>,
  key: string,
  apiName?: string,
): string {
  return apiName || names[key] || key;
}
