/*
 * Every route wears the same look. Some are tools or documents rather than
 * pages of the site: the studio, the estimator, and the proposal and
 * questionnaire a client opens from an email. Those get the same nav and
 * paper, a working-size heading in place of the display one, and a footer
 * that is only its closing line.
 *
 * The inline script in app/layout.tsx applies the same rule before first
 * paint, so keep the two in step.
 */
const TOOL = /^\/(studio|pricing|p|q)(\/|$)/;

export function isTool(pathname: string | null) {
  return TOOL.test(pathname ?? '');
}
