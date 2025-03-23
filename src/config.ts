export const config = {
  prefix: ".",
  embedColor: "#0099ff",
  owner: "800976578410053655",
  defaultCooldown: 3000,
  mongoOptions: {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  },
  media: {
    images: {
      profile: "https://cdn-icons-png.flaticon.com/512/1601/1601145.png",
      commandList: "https://cdn-icons-png.flaticon.com/512/5220/5220369.png",
    },
    emojis: {
      circle_loading: "<a:circle_load:1345297728724402219>",
      edit: "<a:edit:1352916628999897122>",
      no: "<a:no:1345335740577480796>",
      arrow_kanan: "<a:arrow_kanan:1345335733702889502>",
      arrow_kiri: "<a:arrow_kiri:1347561148811317351>",
      yes: "<a:yes:1345335737276432395>",
      discord_loading: "<a:discord_loading:1345335768637374495>",
      announcement: "<a:announcement:1345335771938426940>",
      faq: "<a:faq:1345335741651353641>",
      bell: "<a:bell:1345335778879868958>",
      giveaway_horn: "<a:giveaway_horn:1345335774681497652>",
      crown: "<a:crown:1345335754137538623>",
      yeap: "<a:yeap:1345335258429788160>",
      nope: "<a:nope:1345325529170968606>",
      alert: "<a:alert:1345335745463717920>",
    },
  },
} as const;
