import backIt from "../api/backIt.js";
import handleError from "../utilities/handleError.js";
import insertSibling from "../utilities/insertSibling.js";
import manageClasses from "../utilities/manageClasses.js";
import CreateBoardEntryDialog from "./CreateBoardEntryDialog.js";
import Svg from "./Svg.js";
import Tooltip from "./Tooltip.js";
import { generateKeyBetween } from "../dependencies/fractional-indexing-4.0.0/src/index.js";

const { request: userUpdateBoard } = backIt.registered("userUpdateBoard");

export default class Board extends HTMLElement {
  #databaseId = -1;
  #createButton = null;
  #createSvg = null;
  #deleteButton = null;
  #deleteSvg = null;
  #dragLevel = 0;
  #editButton = null;
  #editSvg = null;
  #form = null;
  #input = null;
  #position = undefined;
  #title = "";
  #titleElement = null;

  constructor({ databaseId, title, dragLevel, position } = {}) {
    super();

    this.draggable = true;
    this._formId = self.crypto.randomUUID();
    this.#databaseId = databaseId ?? this.#databaseId;
    this.#title = title ?? this.#title;
    this.dragLevel = dragLevel ?? this.dataset.dragLevel ?? this.dragLevel;
    this.#position = position ?? this.position;

    this._edit = this.edit.bind(this);
    this._submit = this.submit.bind(this);
    this._delete = this.delete.bind(this);
    this._create = this.create.bind(this);
  }

  get createButton() {
    return this.#createButton;
  }

  get createSvg() {
    return this.#createSvg;
  }

  get databaseId() {
    return this.#databaseId;
  }

  get deleteButton() {
    return this.#deleteButton;
  }

  get deleteSvg() {
    return this.#deleteSvg;
  }

  get dragLevel() {
    return this.#dragLevel;
  }

  get editButton() {
    return this.#editButton;
  }

  get editSvg() {
    return this.#editSvg;
  }

  get form() {
    return this.#form;
  }

  get input() {
    return this.#input;
  }

  get position() {
    return this.#position;
  }

  get title() {
    return this.#title;
  }

  get titleElement() {
    return this.#titleElement;
  }

  set createButton(createButton) {
    this.#createButton = createButton;
  }

  set createSvg(createSvg) {
    this.#createSvg = createSvg;
  }

  set deleteButton(deleteButton) {
    this.#deleteButton = deleteButton;
  }

  set deleteSvg(deleteSvg) {
    this.#deleteSvg = deleteSvg;
  }

  set dragLevel(dragLevel) {
    if (this.dataset.dragLevel != dragLevel) {
      this.dataset.dragLevel = dragLevel;
      return;
    }

    this.#dragLevel = dragLevel;
  }

  set editButton(editButton) {
    this.#editButton = editButton;
  }

  set editSvg(editSvg) {
    this.#editSvg = editSvg;
  }

  set form(form) {
    this.#form = form;
  }

  set input(input) {
    this.#input = input;
  }

  set position(position) {
    if (this.dataset.position !== position) {
      this.dataset.position = position;
      return;
    }

    this.#position = position;
  }

  set title(title) {
    if (this.dataset.title != title) {
      this.dataset.title = title;
      return;
    }

    this.#title = title;
    if (this.titleElement) this.titleElement.textContent = title;
  }

  set titleElement(titleElement) {
    this.#titleElement = titleElement;
  }

  connectedCallback() {
    this.setupDOM();

    this.input.addEventListener("blur", this._submit);
    this.form.addEventListener("submit", this._submit);
    this.editButton.addEventListener("click", this._edit);
    this.deleteButton.addEventListener("click", this._delete);
    this.createButton.addEventListener("click", this._create);
  }

  disconnectedCallback() {
    this.editButton.removeEventListener("click", this._edit);
    this.form.removeEventListener("submit", this._submit);
    this.deleteButton.removeEventListener("click", this._delete);
    this.input.removeEventListener("blur", this._submit);
    this.createButton.removeEventListener("click", this._create);
  }

  setupDOM() {
    this.position = this.dataset.position || this.position;
    this.dataset.position = this.position;

    const header =
      this.querySelector("header") ?? document.createElement("header");

    this.titleElement =
      header.querySelector("[data-title]") ?? document.createElement("p");
    this.titleElement.dataset.title = "";
    this.title =
      this.title || this.dataset.title || this.titleElement.textContent.trim();
    this.titleElement.hidden = false;
    this.titleElement.classList.add("text-swath");
    if (!header.contains(this.titleElement))
      header.insertBefore(this.titleElement, header.firstElementChild);

    this.form = this.querySelector("form") ?? document.createElement("form");
    this.form.id = this._formId;
    this.input = this.querySelector("input") ?? document.createElement("input");
    this.input.type = "text";
    this.input.name = "title";
    if (!this.form.contains(this.input)) {
      this.form.appendChild(this.input);
    }
    this.form.hidden = true;
    if (!header.contains(this.form)) {
      header.insertBefore(this.form, header.firstElementChild);
    }

    this.createButton =
      header.querySelector("button[data-create]") ??
      document.createElement("button");
    this.createButton.type = "button";
    this.createButton.dataset.trigger = "create-board-entry-dialog";
    this.createButton.dataset.action = "showModal";
    this.createButton.dataset.create = true;
    this.createSvg =
      this.createButton.querySelector("aeee-svg") ??
      new Svg({ href: "../assets/icons/sprites.svg#image-plus" });
    if (!this.createButton.contains(this.createSvg))
      this.createButton.appendChild(this.createSvg);
    if (!header.contains(this.createButton))
      insertSibling(this.createButton, this.titleElement, "after");

    this.editButton =
      header.querySelector("button[data-edit]") ??
      document.createElement("button");
    this.editButton.type = "button";
    this.editButton.dataset.edit = true;
    this.editButton.classList.add("border-line-icon");
    this.editSvg =
      this.editButton.querySelector("aeee-svg") ??
      new Svg({ href: "../assets/icons/sprites.svg#square-pen" });
    if (!this.editButton.contains(this.editSvg))
      this.editButton.appendChild(this.editSvg);
    if (!header.contains(this.editButton))
      insertSibling(this.editButton, this.createButton, "after");

    this.deleteButton = header.querySelector("button[data-delete]");
    if (!this.deleteButton) {
      this.deleteButton = document.createElement("button");
      const deleteDialog = document.getElementById("delete-board-entry-dialog");
      if (!deleteDialog) {
        console.error(
          "`dialog#delete-board-entry-dialog` hasn't been found on the page.",
        );
      }
      deleteDialog.appendTrigger(this.deleteButton);
    }
    this.deleteButton.type = "button";
    this.deleteButton.dataset.delete = true;
    this.deleteButton.dataset.trigger = "delete-board-entry-dialog";
    this.deleteButton.dataset.action = "showModal";
    this.deleteButton.classList.add("border-line-icon");
    this.deleteSvg =
      this.deleteButton.querySelector("aeee-svg") ??
      new Svg({ href: "../assets/icons/sprites.svg#trash-2" });
    if (!this.deleteButton.contains(this.deleteSvg))
      this.deleteButton.appendChild(this.deleteSvg);
    if (!header.contains(this.deleteButton))
      insertSibling(this.deleteButton, this.editButton, "after");

    if (!this.contains(header))
      this.insertBefore(header, this.firstElementChild);

    manageClasses(
      [this.createButton, this.editButton, this.deleteButton],
      ["border-line-icon", "no-dash"],
    );

    this._createTooltip = new Tooltip({ text: "Ajouter une vignette" });
    if (!header.contains(this._createTooltip))
      insertSibling(this._createTooltip, this.createButton, "after");

    this._editTooltip = new Tooltip({ text: "Éditer le tableau" });
    if (!header.contains(this._editTooltip))
      insertSibling(this._editTooltip, this.editButton, "after");

    this._deleteTooltip = new Tooltip({ text: "Supprimer le tableau" });
    if (!header.contains(this._deleteTooltip))
      insertSibling(this._deleteTooltip, this.deleteButton, "after");

    manageClasses(
      [this._createTooltip, this._editTooltip, this._deleteTooltip],
      ["m-sm", "anchor-bottom-sr"],
    );

    const createDialog = document.getElementById("create-board-entry-dialog");
    if (!createDialog) {
      console.error(
        "`dialog#create-board-entry-dialog` hasn't been found on the page.",
      );
    }
    createDialog.appendTrigger(this.createButton);
  }

  edit() {
    if (this.editButton.type === "submit") return;
    this.input.value = this.title;
    this.titleElement.hidden = true;
    this.form.hidden = false;
    const [base, id] = this.editSvg.href.split("#");
    this.editSvg.href = base + "#save";
    this.input.focus();
    setTimeout(() => {
      this.editButton.type = "submit";
      this.editButton.setAttribute("form", this._formId);
    }, 0);
  }

  async submit(event) {
    event.preventDefault();
    // used to cancel blur's double submit
    if (
      this.form.hidden === true ||
      (event.type === "blur" && event.relatedTarget === this.editButton)
    )
      return;
    const position = generateKeyBetween(
      this.previousSibling?.position ?? null,
      this.nextSibling?.position ?? null,
    );
    const formData = new FormData(this.form);
    formData.append("position", position);
    await this.update(formData);
  }

  async update(formData) {
    try {
      const response = await userUpdateBoard({
        pathname: `/${this.databaseId}`,
        body: formData,
      });
      const result = await response.json();
      if (response.ok) {
        if (result.id !== this.databaseId) {
          throw new Error(`wrong id returned on an update operation`);
        }
        this.title = result.title;
        this.titleElement.hidden = false;
        this.form.hidden = true;
        this.editButton.type = "button";
        this.editButton.removeAttribute("form");
        const [base, id] = this.editSvg.href.split("#");
        this.editSvg.href = base + "#square-pen";
      }
    } catch (error) {
      handleError({
        text: `Une Erreur est survenue lors de la mise à jour du tableau portant l'id ${this.databaseId}.`,
        error,
      });
    }
  }

  async delete() {
    window.board = this;
    window.dialogType = "board";
    document.getElementById("delete-title").textContent =
      "Supprimer le tableau";
    document.getElementById("delete-message").textContent =
      "Êtes-vous sûr de vouloir supprimer ce tableau ?";
  }

  async create() {
    window.board = this;
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    switch (name) {
      case "data-title":
        this.title = newValue;
        break;
      case "data-drag-level":
        this.dragLevel = newValue;
        break;
      case "data-position":
        this.position = newValue;
        break;
      default:
        break;
    }
  }

  static observedAttributes = [
    "data-title",
    "data-drag-level",
    "data-position",
  ];
}

customElements.define("aeee-board", Board);
