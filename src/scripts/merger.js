// merger.js

document.addEventListener("DOMContentLoaded", function () {
  const fileInput = document.getElementById("file-input");
  const fileList = document.getElementById("file-list");
  const pageSelections = document.getElementById("page-selections");
  const mergeButton = document.getElementById("merge-button");
  const downloadSection = document.getElementById("download-section");
  const downloadLink = document.getElementById("download-link");

  let selectedFiles = [];

  fileInput.addEventListener("change", (e) => {
    const newFiles = Array.from(e.target.files);
    selectedFiles = [...selectedFiles, ...newFiles];
    updateFileList();
    updatePageSelections();
  });

  function updateFileList() {
    fileList.innerHTML = "";
    selectedFiles.forEach((file, index) => {
      const fileItem = document.createElement("div");
      fileItem.className = "file-item";
      fileItem.innerHTML = `
            <span>${file.name}</span>
            <button onclick="removeFile(${index})">Remove</button>
        `;
      fileList.appendChild(fileItem);
    });
  }

  window.removeFile = function (index) {
    selectedFiles.splice(index, 1);
    updateFileList();
    updatePageSelections();
  };

  async function updatePageSelections() {
    pageSelections.innerHTML = "";

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
      const pageCount = pdf.getPageCount();

      const container = document.createElement("div");
      container.className = "page-selection-container";
      container.innerHTML = `
            <label>${file.name}</label>
            <div>Total pages: ${pageCount}</div>
            <input type="text" 
                   id="pages-${i}" 
                   placeholder="Enter pages (e.g., 1,2,3 or 1-5)"
                   data-page-count="${pageCount}">
        `;
      pageSelections.appendChild(container);
    }
  }

  mergeButton.addEventListener("click", async () => {
    if (selectedFiles.length === 0) {
      alert("Please select at least one PDF file");
      return;
    }

    try {
      mergeButton.disabled = true;
      mergeButton.textContent = "Merging...";

      const mergedPdf = await PDFLib.PDFDocument.create();

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
        const pageInput = document.getElementById(`pages-${i}`);
        const pageCount = parseInt(pageInput.dataset.pageCount);
        const pageNumbers = parsePageSelection(pageInput.value, pageCount);

        for (const pageNumber of pageNumbers) {
          const [copiedPage] = await mergedPdf.copyPages(pdf, [pageNumber - 1]);
          mergedPdf.addPage(copiedPage);
        }
      }

      const mergedPdfFile = await mergedPdf.save();
      const blob = new Blob([mergedPdfFile], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      downloadLink.href = url;
      downloadSection.style.display = "block";
    } catch (error) {
      console.error("Error merging PDFs:", error);
      alert("Error merging PDFs. Please try again.");
    } finally {
      mergeButton.textContent = "Merge PDFs";
      mergeButton.disabled = false;
    }
  });

  function parsePageSelection(input, pageCount) {
    if (!input.trim()) {
      return Array.from({ length: pageCount }, (_, i) => i + 1);
    }

    const pages = new Set();
    const parts = input.split(",");

    for (const part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map((num) => parseInt(num.trim()));
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let i = start; i <= Math.min(end, pageCount); i++) {
            pages.add(i);
          }
        }
      } else {
        const pageNum = parseInt(part.trim());
        if (!isNaN(pageNum) && pageNum > 0 && pageNum <= pageCount) {
          pages.add(pageNum);
        }
      }
    }

    return Array.from(pages).sort((a, b) => a - b);
  }
});
