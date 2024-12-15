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
      reminder: "https://cdn-icons-png.flaticon.com/512/1792/1792931.png",
      error: "https://cdn-icons-png.flaticon.com/512/2883/2883263.png",
      success: "https://cdn-icons-png.flaticon.com/512/7518/7518748.png",
      loading: "https://cdn-icons-png.flaticon.com/512/4767/4767155.png",
      profile: "https://cdn-icons-png.flaticon.com/512/1601/1601145.png",
      commandList: "https://cdn-icons-png.flaticon.com/512/5220/5220369.png",
    },
  },
} as const;
