import backIt from "../api/backIt.js";
import Board from "../classes/Board.js";
import handleError from "../utilities/handleError.js";
import insertSibling from "../utilities/insertSibling.js";
import { generateKeyBetween } from "../dependencies/fractional-indexing-4.0.0/src/index.js";

const { request: userCreateBoard } = backIt.registered("userCreateBoard");

export default class AddBoardButton extends HTMLButtonElement {
  constructor() {
    super();

    this.addEventListener("click", async (event) => {
      const position = generateKeyBetween(
        this.previousSibling?.position ?? null,
        this.nextSibling?.position ?? null,
      );

      let formData = new FormData();
      formData.append("title", "Nouveau tableau");
      formData.append("position", position);

      try {
        const response = await userCreateBoard({
          body: formData,
        });
        const result = await response.json();
        if (response.ok) {
          insertSibling(
            new Board({
              databaseId: result.id,
              dragLevel: 1,
              title: result.title,
              position,
            }),
            this,
            "before",
          );
        }
      } catch (error) {
        handleError({
          text: `Une Erreur est survenue lors de la création d'un tableau.`,
          error,
        });
      }
    });
    this.addEventListener("dragover", (e) => {
      if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
    });
  }
}

customElements.define("aeee-add-board-button", AddBoardButton, {
  extends: "button",
});
