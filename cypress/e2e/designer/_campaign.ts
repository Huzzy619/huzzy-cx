// Shared setup for the S32 campaign specs: a draft campaign with a published agent and a voice channel.

export function createDraftCampaign(name = `Campaign ${Date.now()}`) {
  return cy.loginSession("owner").then((session) =>
    cy.createPublishedVoiceAgent(session).then((agent) =>
      cy
        .tenantRequest("POST", "/telephony/trunks", {
          contact_centre_id: agent.contact_centre_id,
          name: `Outbound ${Date.now()}`,
          numbers: [`+23480${Date.now().toString().slice(-8)}`],
          allowed_addresses: ["203.0.113.10"],
        })
        .then(() => cy.tenantRequest<{ items: { id: string; channel: string }[] }>("GET", `/contact-centres/${agent.contact_centre_id}/channels?page_size=100`))
        .then((channels) => {
          const voice = channels.items.find((channel) => channel.channel.toLowerCase() === "voice");
          return cy.tenantRequest<{ id: string }>("POST", "/campaigns", {
            contact_centre_id: agent.contact_centre_id,
            channel_connection_id: voice?.id,
            voice_agent_id: agent.id,
            name,
            purpose: "service",
          });
        }),
    ),
  );
}
