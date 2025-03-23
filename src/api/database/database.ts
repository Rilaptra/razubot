import { Router } from "express";
import Imagen from "../../database/models/Imagen";

const router = Router();
router.get("/:method/:id", async (req, res) => {
  const { method, id } = req.params;
  // extract query
  const query = req.query;

  switch (method) {
    case "imagen":
      if (!id) {
        res.status(400).send({ message: "Missing id", code: "BAD_REQUEST" });
        return;
      }

      try {
        const image = await Imagen.findById(id);
        if (!image) {
          res
            .status(404)
            .send({ message: "Image not found", code: "NOT_FOUND" });
          return;
        }
        if (query.fullData) {
          res.json(image.toJSON());
          return;
        }
        // Set content type to image/png
        res.setHeader("Content-Type", "image/png");

        // Set cache control headers for better performance.  Consider adjusting max-age based on your needs.
        res.setHeader("Cache-Control", "public, max-age=31536000"); // 1 year

        // Send the image data to the client.
        res.send(image.imageData);
      } catch (error) {
        res.status(500).send({
          message: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
        console.log(error);
      }
      break;

    default:
      res.json({ method, id });
      break;
  }
});

router.get("/", async (req, res) => {
  // send error missing method or id
  res
    .status(400)
    .send({ message: "Missing method or id", code: "BAD_REQUEST" });
});

export default router;
