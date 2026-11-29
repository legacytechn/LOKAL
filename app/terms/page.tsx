import Legal from "@/components/Legal";

export default function Terms() {
  return (
    <Legal
      title="Terms of Service"
      sections={[
        { title: "Introduction", body: ["Welcome to Abode NG. By creating an account or using the site you agree to these Terms. If you do not agree, please do not use Abode NG."] },
        { title: "Using Abode NG", body: ["Abode NG is a platform that connects house seekers with property agents. We do not own, rent or sell any listed property, and we are not a party to any agreement between you and an agent."] },
        { title: "Accounts", body: ["You must give accurate information and keep your password safe. You are responsible for activity on your account."] },
        { title: "Listings and agents", body: [[
          "Agents must submit a valid ID to earn the verified badge.",
          "Listings must be accurate, current and for properties the agent is authorised to advertise.",
          "Fake or misleading listings are removed and the agent may be suspended.",
        ]] },
        { title: "Fees and payments", body: ["Fees are set by agents, not Abode NG. Always inspect a property and confirm all amounts before paying."] },
        { title: "Reporting and removal", body: ["Anyone can report a listing or agent that looks fake, already taken or misleading. We review reports, may remove listings, and may suspend or ban agents who post inaccurate or fraudulent listings."] },
        { title: "Contact us", body: ["Questions about these Terms? Reach us through the Contact page."] },
      ]}
    />
  );
}
