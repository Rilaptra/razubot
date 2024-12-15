import { Router } from "express";

const router = Router();
router.get("/:method/:id", async (req, res) => {
  const { method, id } = req.params;
  res.send({ method, id });
});

export default router;
