import AddBoardButton from "../classes/AddBoardButton.js";
import backIt from "../api/backIt.js";
import Board from "../classes/Board.js";
import CreateBoardEntryDialog from "../classes/CreateBoardEntryDialog.js";
import CreateBoardEntryForm from "../classes/CreateBoardEntryForm.js";
import CustomizableFileInput from "../classes/CustomizableFileInput.js";
import debug from "../utilities/debug.js";
import DeleteDialog from "../classes/DeleteDialog.js";
import Details from "../classes/Details.js";
import DragAndDrop from "../classes/DragAndDrop.js";
import DragSorter from "../classes/DragSorter.js";
import Gallery from "../classes/Gallery.js";
import handleError from "../utilities/handleError.js";
import initAnchors from "../utilities/initAnchors.js";
import initDrawers from "../utilities/initDrawer.js";
import insertSibling from "../utilities/insertSibling.js";
import Pagination from "../classes/Pagination.js";
import Svg from "../classes/Svg.js";
import ThemeSwitch from "../classes/ThemeSwitch.js";
import Tooltip from "../classes/Tooltip.js";
import UploadImageForm from "../classes/UploadImageForm.js";
import UpdateBoardEntryForm from "../classes/UpdateBoardEntryForm.js";
import updateBoardEntryDialog from "../classes/UpdateBoardEntryDialog.js";
import { createThumbnail } from "../classes/Thumbnail.js";
import { generateKeyBetween } from "../dependencies/fractional-indexing-4.0.0/src/index.js";

initAnchors();
initDrawers();

const { request: readBoards } = backIt.registered("readBoards");
const { request: readBoardEntries } = backIt.registered("readBoardEntries");
const { request: readImage } = backIt.registered("readImage");

window.onSortedDragEnd = (event) => {
  const element = event.target;
  const board = event.target.closest("aeee-board");
  if (!board) return;
  if (!element.databaseId) return;
  if (!element.position) return;

  const position = generateKeyBetween(
    element.previousSibling?.position ?? null,
    element.nextSibling?.position ?? null,
  );
  const formData = new FormData();
  formData.append("position", position);
  switch (element.nodeName.toLowerCase()) {
    case "aeee-board":
      element.update(formData);
      break;
    case "aeee-thumbnail":
      formData.append("boardId", board.databaseId);
      element.update(formData);
      break;
    default:
      break;
  }
};

const boards = await readBoards()
  .then((response) => response.json())
  .then((result) =>
    result.boards.sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : 0,
    ),
  )
  .catch((error) =>
    handleError({
      text: `Une Erreur est survenue lors de la récupération des tableaux.`,
      error,
    }),
  );
console.info("loaded boards at page initialization", JSON.stringify(boards));

const insertedBoards = boards.map((board) => {
  try {
    return {
      instance: board,
      element: insertSibling(
        new Board({
          databaseId: board.id,
          dragLevel: 1,
          title: board.title,
          position: board.position,
        }),
        document.getElementById("add-board-button"),
        "before",
      ),
    };
  } catch (error) {
    handleError({
      text: `Une erreur est survenue lors de l'insertion du tableau portant l'identifiant n°${board.id} au sein de la page.`,
      error,
    });
  }
});
console.info(
  "inserted boards at page initialization",
  JSON.stringify(insertedBoards),
);

let boardEntries = await Promise.all(
  insertedBoards.map(({ instance: board }) =>
    readBoardEntries({
      queries: { board_id: board.id },
    })
      .then((response) => response.json())
      .then((result) =>
        result.boardEntries.sort((a, b) =>
          a.position < b.position ? -1 : a.position > b.position ? 1 : 0,
        ),
      )
      .catch((error) =>
        handleError({
          text: `Une Erreur est survenue lors de la récupération des vignettes correspondantes aux entrées du tableau portant l'identifiant n°${board.id}.`,
          error,
        }),
      ),
  ),
).then((response) => response.flat());
console.info(
  "loaded boardEntries at page initialization",
  JSON.stringify(boardEntries),
);

const imageIds = new Set(boardEntries.map((it) => it.imageId));
const images = await Promise.allSettled(
  Array.from(imageIds).map((id) => {
    return readImage({
      pathname: `/${id}`,
    })
      .then((response) => response.json())
      .catch((error) =>
        handleError({
          text: `Une erreur est survenue lors de la récupération de l'image portant l'identifiant n°${id}.`,
          error,
        }),
      );
  }),
).then((result) =>
  result
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value),
);
console.info("loaded images at page initialization", JSON.stringify(images));

for (const boardEntry of boardEntries) {
  const { element: boardElement } = insertedBoards.find(
    (it) => it.instance.id === boardEntry.boardId,
  );
  if (!boardElement) continue;
  const image = images.find((it) => it.id === boardEntry.imageId);
  if (!image) continue;
  createThumbnail(boardElement, boardEntry, image, {
    isEditable: true,
    isDeletable: true,
  });
}
