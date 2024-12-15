import { Embed, EmbedBuilder } from "discord.js";
import { Router } from "express";
import { loggerBot } from "../../utils/Utils";

const router = Router();
router.get("/:id/", async (req, res) => {
  const { id } = req.params;
  const channel = await req.client.channels.fetch(id).catch(() => null);
  if (!channel) {
    res.status(404).send({
      message: "Channel not found",
      code: "NOT_FOUND",
    });
    return;
  }
  if (channel.isDMBased()) {
    res.status(200).send({ channel: channel });
    return;
  }
  res.status(200).send({ channel: channel });
  return;
});

router.post("/:id/", async (req, res) => {
  const { id } = req.params;
  const channel = await req.client.channels.fetch(id).catch(() => null);
  if (!channel) {
    res.status(404).send({
      message: "Channel not found",
      code: "NOT_FOUND",
    });
    return;
  }
  if (channel.isSendable()) {
    if (!req.body?.embeds) {
      res.status(400).send({
        message: "Missing embeds",
        code: "MISSING_EMBEDS",
      });
      return;
    }
    try {
      req.body.embeds[0].color = parseInt(
        req.body.embeds[0].color.replace("#", ""),
        16
      );
      channel.send(req.body);
      res.status(200).send({ message: "Success" });
    } catch (error) {
      res.status(500).send({
        message: "Failed to send message",
        code: "INTERNAL_SERVER_ERROR",
      });
      loggerBot(`Failed to send message: ${error}`, true);
    }
  }
});
export default router;
