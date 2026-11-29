import backIt from "../api/backIt.js";
import Board from "../classes/Board.js";
import handleError from "../utilities/handleError.js";
import insertSibling from "../utilities/insertSibling.js";

const { request: userCreateBoard } = backIt.registered("userCreateBoard");

export default class AddBoardButton extends HTMLButtonElement {
  constructor() {
    super();

    this.addEventListener("click", async (event) => {
      let position =
        Array.from(event.target.parentElement?.children).findIndex((it) => {
          return it === event.target;
        }) + 1;
    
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
            new Board({ databaseId: result.id, dragLevel: 1, title: result.title }),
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
