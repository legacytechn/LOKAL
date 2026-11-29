import Legal from "@/components/Legal";

export default function Privacy() {
  return (
    <Legal
      title="Privacy Policy"
      sections={[
        { title: "Overview", body: ["Your privacy matters to us. This policy explains what information Abode NG collects, why, and the choices you have."] },
        { title: "Information we collect", body: [[
          "Account details: name, email address, phone number and password.",
          "Agent verification documents, such as a government ID.",
          "Listings, favourites, searches and reports you make.",
          "Basic device and usage data to keep the service running.",
        ]] },
        { title: "How we use it", body: ["We use your information to run your account, show relevant homes, verify agents, review reports and keep Abode NG safe."] },
        { title: "Sharing", body: ["We do not sell your personal data. Your phone number is shown to others only when you are an agent and publish a listing."] },
        { title: "Your choices", body: ["You can update your details in your account, ask us to delete your account and data, and opt out of non-essential messages. Contact us to make a request."] },
        { title: "Security", body: ["We use industry-standard protections, including encrypted connections and access controls. No system is completely secure, so keep your password private."] },
        { title: "Contact us", body: ["Questions about this policy? Reach us through the Contact page."] },
      ]}
    />
  );
}
