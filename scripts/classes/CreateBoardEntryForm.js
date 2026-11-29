import backIt from "../api/backIt.js";
import handleError from "../utilities/handleError.js";
import Thumbnail from "./Thumbnail.js";
import { generateNKeysBetween } from "../dependencies/fractional-indexing-4.0.0/src/index.js";

const { request: userCreateBoardEntries } = backIt.registered(
  "userCreateBoardEntries",
);

export default class CreateBoardEntryForm extends HTMLFormElement {
  #submitButton = null;

  constructor({ submitButton } = {}) {
    super();

    this.submitButton =
      submitButton ??
      this.querySelector('button[type="submit"]') ??
      this.submitButton;

    this._submit = this.submit.bind(this);
  }

  connectedCallback() {
    this.submitButton =
      this.querySelector('button[type="submit"]') ?? this.submitButton;

    this.addEventListener("submit", this._submit);
  }

  disconnectedCallback() {
    this.removeEventListener("submit", this._submit);
  }

  get submitButton() {
    return this.#submitButton;
  }

  set submitButton(submitButton) {
    this.#submitButton = submitButton;
  }

  async submit(event) {
    event.preventDefault();
    try {
      if (!window.board) {
        throw new Error(
          `Invalid property \`window.board\` should not be (${window.board}).`,
        );
      }
      const body = [];
      const selectedThumbnails = Array.from(
        this.querySelectorAll("aeee-thumbnail"),
      ).filter((thumbnail) => thumbnail.dataset.isChecked === "true");
      const boardThumbnails = window.board.querySelectorAll("aeee-thumbnail");
      const lexicographicKeys = generateNKeysBetween(
        boardThumbnails[boardThumbnails.length - 1]?.position ?? null,
        null,
        selectedThumbnails.length,
      );
 
      for (const [i, thumbnail] of selectedThumbnails.entries()) {
        const dto = {};
        dto.caption = thumbnail.caption;
        dto.position = lexicographicKeys[i];
        dto.boardId = window.board.databaseId;
        dto.imageId = thumbnail.databaseId;
        body.push(dto);
      }

      const response = await userCreateBoardEntries({
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (response.status === 201) {
        for (const [i, thumbnail] of selectedThumbnails.entries()) {
          thumbnail.isSelectable = false;
          thumbnail.isChecked = false;
          thumbnail.draggable = true;
          thumbnail.dataset.dragLevel = 2;
          thumbnail.databaseId = result[i].id;
          thumbnail.position = result[i].position;
          window.board.appendChild(thumbnail);
        }
        this.closest("dialog")?.close();
      }
    } catch (error) {
      handleError({
        text: `Une Erreur est survenue lors de la création d'une vignette au sein du tableau portant l'identifiant n°${window.board.databaseId}.`,
        error,
      });
    }
  }
}

customElements.define("aeee-create-board-entry-form", CreateBoardEntryForm, {
  extends: "form",
});
