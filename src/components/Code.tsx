/** Test source, with strings picked out. */
export const Code = ({ source }: { source: string }) => (
  <pre className="code" tabIndex={0} aria-label="Test code">
    <code>{source.split(/('[^'\n]*')/).map((text, index) => (index % 2 ? <i key={index}>{text}</i> : text))}</code>
  </pre>
);
