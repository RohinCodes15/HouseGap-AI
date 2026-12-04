import { Link, useParams } from "react-router";
import { PageHead } from "../components/Panels";
import { StateBlock } from "../components/StateBlock";

export default function ProjectDetail() {
  const { id = "" } = useParams();
  return (
    <div className="page">
      <PageHead eyebrow="Project record" title="Project not found" />
      <StateBlock
        variant="empty"
        level={2}
        title="No project matches this address"
        action={<Link className="btn ghost small" to="/projects">Back to the explorer</Link>}
      >
        {`No record with the reference "${id}" is loaded. Project records arrive with the project data export.`}
      </StateBlock>
    </div>
  );
}
