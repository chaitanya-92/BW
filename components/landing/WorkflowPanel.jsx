export function Panel({ className = "", children, ...props }) {
  return (
    <div className={"bc-panel bc-workflow-panel " + className} {...props}>
      {children}
    </div>
  );
}

export function PanelRow({ className = "", part, children, ...props }) {
  return (
    <div className={"bc-workflow-row " + className} data-part={part} {...props}>
      {children}
    </div>
  );
}

export function PanelLabel({ className = "", children, ...props }) {
  return (
    <span className={className} {...props}>
      {children}
    </span>
  );
}
