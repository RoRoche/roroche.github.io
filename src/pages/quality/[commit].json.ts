import { report } from '../../lib/website-quality';
export function getStaticPaths() {
  return report ? [{ params: { commit: report.commit } }] : [];
}
export function GET() {
  return Response.json(report);
}
