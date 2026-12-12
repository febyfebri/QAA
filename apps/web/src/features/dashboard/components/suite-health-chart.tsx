import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const suites = [
  { name: 'Checkout & Promo', passed: 39, failed: 3 },
  { name: 'Auth & SSO', passed: 28, failed: 0 },
  { name: 'Catalog Search', passed: 32, failed: 4 },
];

export function SuiteHealthChart() {
  return <ResponsiveContainer width="100%" height="100%"><BarChart accessibilityLayer data={suites} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}><defs><pattern id="failed-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--color-warning)" fillOpacity="0.25"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-warning)" strokeWidth="3"/></pattern></defs><CartesianGrid vertical={false} stroke="var(--color-border)"/><XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} interval={0}/><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 10 }}/><Tooltip/><Legend verticalAlign="bottom" height={28} iconType="circle"/><Bar dataKey="passed" name="Passed" stackId="tests" fill="var(--color-primary)" maxBarSize={36}/><Bar dataKey="failed" name="Failed" stackId="tests" fill="url(#failed-hatch)" stroke="var(--color-warning)" strokeWidth={1} radius={[3, 3, 0, 0]} maxBarSize={36}/></BarChart></ResponsiveContainer>;
}
