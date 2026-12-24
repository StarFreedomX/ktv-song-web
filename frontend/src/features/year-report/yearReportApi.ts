import type { PersonReport, SiteReport } from "./types";

/** 总结的年份，页面文案和接口都用它。 */
export const REPORT_YEAR = 2026;

const OPENS_AT = Date.parse(`${REPORT_YEAR}-12-25T00:00:00+08:00`);

/** 12 月 25 日 0 点开放，在那之前接口也不给数据。 */
export const isReportOpen = () => Date.now() >= OPENS_AT;

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`/api/yearReport/${path}`);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success)
    throw new Error(data?.msg || "服务暂不可用，请稍后重试");
  return data;
}

export const fetchSiteReport = () =>
  request<{ site: SiteReport }>(`site?year=${REPORT_YEAR}`).then(
    ({ site }) => site,
  );

export const fetchPersonReport = (name: string) =>
  request<{ person: PersonReport }>(
    `person?year=${REPORT_YEAR}&name=${encodeURIComponent(name)}`,
  ).then(({ person }) => person);
