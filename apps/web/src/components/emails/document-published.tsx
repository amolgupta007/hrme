import { Html, Head, Preview, Body, Container, Section, Text, Button, Hr } from "@react-email/components";

interface DocumentPublishedEmailProps {
  employeeName: string;
  orgName: string;
  documentName: string;
  /** Human label for the document category, e.g. "policy". */
  categoryLabel: string;
  /** How the employee acknowledges: typed-name signature or one click. */
  ackMethod: "type_name" | "audit_trail";
  documentUrl: string;
}

const CATEGORY_ICON: Record<string, string> = {
  policy: "📋",
  contract: "📝",
};

export function DocumentPublishedEmail({
  employeeName = "Team Member",
  orgName = "Your company",
  documentName = "Workplace Conduct Policy",
  categoryLabel = "policy",
  ackMethod = "type_name",
  documentUrl = "https://jambahr.com/dashboard/documents",
}: DocumentPublishedEmailProps) {
  const icon = CATEGORY_ICON[categoryLabel] ?? "📄";
  return (
    <Html>
      <Head />
      <Preview>{`${orgName} has shared “${documentName}” for you to acknowledge`}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Text style={headingStyle}>A new {categoryLabel} needs your acknowledgement</Text>
          <Text style={textStyle}>
            Hi <strong>{employeeName}</strong>, {orgName} has shared a new {categoryLabel} on JambaHR.
            Please read it and confirm you have understood it.
          </Text>

          <Section style={detailsStyle}>
            <Text style={titleRowStyle}>
              {icon} <strong>{documentName}</strong>
            </Text>
            <Text style={ackStyle}>
              {ackMethod === "type_name"
                ? "Acknowledge by typing your full name."
                : "Acknowledge with one click."}
            </Text>
          </Section>

          <Button style={buttonStyle} href={documentUrl}>
            Read &amp; acknowledge
          </Button>

          <Hr style={hrStyle} />
          <Text style={footerStyle}>
            Sent from JambaHR on behalf of {orgName}. You are receiving this because this document
            was shared with everyone in your company.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: "#f8f9fa",
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};

const containerStyle = {
  margin: "0 auto",
  padding: "32px 24px",
  maxWidth: "560px",
};

const headingStyle = {
  fontSize: "20px",
  fontWeight: "700" as const,
  color: "#1a1a2e",
  marginBottom: "16px",
};

const textStyle = {
  fontSize: "14px",
  color: "#4a4a5a",
  lineHeight: "1.6",
};

const detailsStyle = {
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  border: "1px solid #e5e7eb",
  padding: "16px 20px",
  margin: "20px 0",
};

const titleRowStyle = {
  fontSize: "15px",
  color: "#1a1a2e",
  margin: "0",
};

const ackStyle = {
  fontSize: "13px",
  color: "#b45309",
  fontWeight: "600" as const,
  margin: "10px 0 0",
};

const buttonStyle = {
  backgroundColor: "#2a9d8f",
  borderRadius: "8px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600" as const,
  textDecoration: "none",
  textAlign: "center" as const,
  display: "block",
  padding: "12px 24px",
};

const hrStyle = {
  borderColor: "#e5e7eb",
  marginTop: "32px",
};

const footerStyle = {
  fontSize: "12px",
  color: "#9ca3af",
  marginTop: "16px",
};

export default DocumentPublishedEmail;
