(function() {
    const PAGE_SIZE = 20;
    const tbody = document.getElementById("animeTableBody");
    const searchInput = document.getElementById("searchInput");
    const genreSelect = document.getElementById("genreSelect");
    const typeSelect = document.getElementById("typeSelect");
    const maxEpisodesInput = document.getElementById("maxEpisodesInput");
    const resultCount = document.getElementById("resultCount");
    const treemapGenre1 = document.getElementById("treemapGenre1");
    const treemapGenre2 = document.getElementById("treemapGenre2");
    const treemapGenre3 = document.getElementById("treemapGenre3");
    const vegaTooltipOptions = { theme: "dark" };
  
    let allAnime = [];
    let genreLabelMap = {};
  
    function formatNumber(num) {
      if (!num && num !== 0) return "";
      return Number(num).toLocaleString("en-US");
    }
  
    function sortByScore(rows) {
      return [...rows].sort((a, b) => (b.score || 0) - (a.score || 0));
    }
  
    function cleanGenre(raw) {
      if (!raw) return null;
      let g = String(raw).trim().replace(/[\[\]]/g, "").replace(/\s+/g, " ");
      if (!g) return null;
  
      return {
        key: g.toLowerCase(),
        label: g
          .split(" ")
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      };
    }
  
    function renderTable(rows) {
      tbody.innerHTML = "";
      rows.slice(0, PAGE_SIZE).forEach(row => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>
            <div>${row.title_english || row.title}</div>
            <div class="small-text">${row.type?.toUpperCase() || ""}</div>
          </td>
          <td>${row.title_japanese || row.title}</td>
          <td>${row.type?.toUpperCase() || ""}</td>
          <td class="score-cell">${row.score != null ? row.score.toFixed(1) : ""}</td>
          <td>${formatNumber(row.members)}</td>
          <td>${row.episodes || ""}</td>
          <td>${row.start_year || ""}</td>
          <td>${row.genresArray.map(g => `<span class="pill">${g}</span>`).join("")}</td>
          <td>${row.demographicsArray.map(d => `<span class="pill">${d}</span>`).join("")}</td>
          <td>${row.studiosArray.slice(0,2).map(s => `<span class="pill">${s}</span>`).join("")}</td>
        `;
        tbody.appendChild(tr);
      });
      resultCount.textContent = `${rows.length} matches (showing ${Math.min(rows.length,20)})`;
    }
  
    function renderRatingChart(rows) {
      const validRows = rows.filter(r => r.score && r.start_year);
      const chartData = validRows.map(r => ({
        year: r.start_year,
        score: r.score,
        type_group: r.type?.toLowerCase() || "other",
        anime_id: r.anime_id
      }));
  
      const spec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        width: "container",
        height: 350,
        data: { values: chartData },
        layer: [
          {
            transform: [{
              filter: "datum.type_group == 'tv' || datum.type_group == 'movie' || datum.type_group == 'ova'"
            }],
            mark: { type: "line", point: { filled: true, size: 80 } },
            encoding: {
              x: { field: "year", type: "ordinal", title: "Year" },
              y: { aggregate: "mean", field: "score", type: "quantitative", title: "Avg Score" },
              color: {
                field: "type_group",
                scale: {
                  domain: ["tv", "movie", "ova"],
                  range: ["#60a5fa", "#f97316", "#a855f7"]
                },
                title: "Type"
              },
              tooltip: [
                { field: "year", type: "ordinal", title: "Year" },
                { field: "type_group", type: "nominal", title: "Type" },
                { aggregate: "mean", field: "score", type: "quantitative", title: "Avg Score", format: ".2f" },
                { aggregate: "count", field: "anime_id", title: "# of Titles" }
              ]
            }
          },
          {
            mark: { type: "line", strokeDash: [4, 4], strokeWidth: 2, color: "#9ca3af" },
            encoding: {
              x: { field: "year", type: "ordinal", title: "Year" },
              y: { aggregate: "mean", field: "score", type: "quantitative", title: "Overall Avg. Score" },
              tooltip: [
                { field: "year", type: "ordinal", title: "Year" },
                { aggregate: "mean", field: "score", type: 
                "quantitative", title: 
                "Overall Avg", format: ".2f" },
                { aggregate: "count", field: "anime_id", title: "# of Titles (All Types)" }
              ]
            }
          }
        ]
      };
  
      vegaEmbed("#ratingChart", spec, { actions: false, tooltip: vegaTooltipOptions });
    }
  
    function renderBoxplot(rows) {
      const container = document.getElementById("boxplotChart");
      if (!container) return;
  
      const valid = rows.filter(r =>
        r.score != null &&
        r.type != null &&
        String(r.type).trim() !== ""
      );
  
      if (!valid.length) {
        container.innerHTML = '<p class="meta">No data for current filters.</p>';
        return;
      }
  
      const boxData = valid.map(r => ({
        type: String(r.type).trim(),
        score: Number(r.score)
      }));
  
      const spec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        title: "Distribution of Ratings by Type (Boxplot)",
        width: "container",
        height: 420,
        data: { values: boxData },
        layer: [
          {
            mark: { type: "boxplot", extent: 1.5 },
            encoding: {
              x: {
                field: "type",
                type: "nominal",
                title: "Type",
                axis: { labelAngle: 0 }
              },
              y: {
                field: "score",
                type: "quantitative",
                title: "Rating Score",
                scale: { domain: [0, 10] }
              },
              color: {
                field: "type",
                type: "nominal",
                legend: { title: "Type" }
              },
              tooltip: [
                { field: "type", title: "Type" },
                { aggregate: "min", field: "score", title: "Min" },
                { aggregate: "q1", field: "score", title: "Q1" },
                { aggregate: "median", field: "score", title: "Median" },
                { aggregate: "q3", field: "score", title: "Q3" },
                { aggregate: "max", field: "score", title: "Max" }
              ]
            }
          },
          {
            mark: { type: "point", size: 35, opacity: 0.5 },
            transform: [{ calculate: "random() * 0.6 - 0.3", as: "jitter" }],
            encoding: {
              x: {
                field: "type",
                type: "nominal",
                title: "Type",
                axis: { labelAngle: 0 }
              },
              xOffset: { field: "jitter" },
              y: { field: "score", type: "quantitative" },
              color: { field: "type", type: "nominal" },
              tooltip: [
                { field: "type", title: "Type" },
                { field: "score", title: "Score" }
              ]
            }
          }
        ]
      };
  
      vegaEmbed("#boxplotChart", spec, { actions: false, tooltip: vegaTooltipOptions })
        .then(() => console.log("boxplot rendered"))
        .catch(err => console.error("boxplot error:", err));
    }
  
    function renderScatter(rows) {
      const container = document.getElementById("scatterChart");
      if (!container) return;
  
      const valid = rows.filter(r =>
        r.score != null &&
        r.members != null &&
        !Number.isNaN(Number(r.score)) &&
        !Number.isNaN(Number(r.members))
      );
  
      if (!valid.length) {
        container.innerHTML = '<p class="meta"> No anime match currently applied filters. Sorry :( </p>';
        return;
      }
  
      const scatterData = valid.map(r => ({
        type: String(r.type || "Unknown").trim(),
        score: Number(r.score),
        members: Number(r.members),
        title: r.title_english || r.title || "",
        year: r.start_year || ""
      }));
  
      const spec = {
        $schema: "https://vega.github.io/schema/vega-lite/v5.json",
        title: "Average Score vs. Total Rankings",
        width: "container",
        height: 420,
        data: { values: scatterData },
        mark: { type: "circle", opacity: 0.6 },
        encoding: {
          x: {
            field: "members",
            type: "quantitative",
            title: "Total Number of Rankings (Members)",
            scale: { type: "log" }
          },
          y: {
            field: "score",
            type: "quantitative",
            title: "Average Score",
            scale: { domain: [0, 10] }
          },
          color: {
            field: "type",
            type: "nominal",
            title: "Type"
          },
          tooltip: [
            { field: "title", title: "Title" },
            { field: "type", title: "Type" },
            { field: "score", title: "Score", format: ".2f" },
            { field: "members", title: "Total Rankings", format: ",.0f" },
            { field: "year", title: "Year" }
          ]
        }
      };
  
      vegaEmbed("#scatterChart", spec, { actions: false, tooltip: vegaTooltipOptions })
        .then(() => console.log("scatterplot rendered"))
        .catch(err => console.error("Scatter error:", err));
    }
  
    function renderTreemap(rowsForTreemap) {
      const container = document.getElementById("treemapChart");
      if (!container) return;
  
      const selectedGenreKeys = [
        treemapGenre1.value,
        treemapGenre2.value,
        treemapGenre3.value
      ].filter((v, i, arr) => v && arr.indexOf(v) === i);
  
      if (!rowsForTreemap.length) {
        container.innerHTML = '<p class="meta">No data for current filters.</p>';
        return;
      }
  
      if (!selectedGenreKeys.length) {
        container.innerHTML = '<p class="meta">Select at least one genre for the treemap.</p>';
        return;
      }
  
      const nodes = [];
      nodes.push({ id: "root", parent: null });
  
      selectedGenreKeys.forEach(key => {
        const label = genreLabelMap[key] || key;
        nodes.push({
          id: `g_${key}`,
          parent: "root",
          genre: label
        });
      });
  
      const byGenre = {};
      rowsForTreemap.forEach(row => {
        const keys = row.genreKeysArray || [];
        selectedGenreKeys.forEach(key => {
          if (keys.includes(key)) {
            if (!byGenre[key]) byGenre[key] = [];
            byGenre[key].push(row);
          }
        });
      });
  
      selectedGenreKeys.forEach(key => {
        const label = genreLabelMap[key] || key;
        const list = (byGenre[key] || [])
          .slice()
          .sort((a, b) => (b.score || 0) - (a.score || 0))
          .slice(0, 5);
  
        list.forEach((row, idx) => {
          const englishTitle = row.title_english || row.title || "";
          nodes.push({
            id: `leaf_${key}_${row.anime_id}_${idx}`,
            parent: `g_${key}`,
            genre: label,
            genre_key: key,
            title: englishTitle,
            rank: idx + 1,
            year: row.start_year || "",
            episodes: row.episodes != null ? row.episodes : "",
            score: row.score || 0,
            value: row.score || 0
          });
        });
      });
  
      if (nodes.length <= 1) {
        container.innerHTML = '<p class="meta">No matching titles for the selected genres.</p>';
        return;
      }
  
      const spec = {
        $schema: "https://vega.github.io/schema/vega/v5.json",
        width: 800,
        height: 400,
        autosize: { type: "fit", contains: "padding" },
        background: "#020617",
        data: [
          {
            name: "tree",
            values: nodes,
            transform: [
              { type: "stratify", key: "id", parentKey: "parent" },
              {
                type: "treemap",
                field: "value",
                sort: { field: "value", order: "descending" },
                size: [{ signal: "width" }, { signal: "height" }],
                paddingInner: 2,
                paddingOuter: 2,
                round: true
              }
            ]
          }
        ],
        scales: [
          {
            name: "color",
            type: "ordinal",
            domain: { data: "tree", field: "genre" },
            range: { scheme: "category10" }
          }
        ],
        legends: [
          {
            fill: "color",
            title: "Genre",
            orient: "right",
            labelColor: "#e5e7eb",
            titleColor: "#e5e7eb"
          }
        ],
        marks: [
          {
            type: "rect",
            from: { data: "tree" },
            encode: {
              enter: {
                stroke: { value: "#111827" },
                strokeWidth: { value: 1 }
              },
              update: {
                x: { field: "x0" },
                y: { field: "y0" },
                x2: { field: "x1" },
                y2: { field: "y1" },
                fill: [
                  { test: "datum.parent === null", value: "#020617" },
                  { test: "datum.parent === 'root'", value: "#020617" },
                  { scale: "color", field: "genre" }
                ],
                tooltip: {
                  signal:
                    "!datum.children && datum.parent && datum.parent !== 'root' ? " +
                    "'Genre: ' + datum.genre + '\\n' +" +
                    "'Rank: ' + datum.rank + '\\n' +" +
                    "'Title: ' + datum.title + '\\n' +" +
                    "'Year: ' + datum.year + '\\n' +" +
                    "'Episodes: ' + datum.episodes + '\\n' +" +
                    "'Score: ' + format(datum.score, '0.0')" +
                    " : ''"
                }
              }
            }
          },
          {
            type: "text",
            from: { data: "tree" },
            encode: {
              update: {
                x: { signal: "datum.x0 + 4" },
                y: { signal: "datum.y0 + 12" },
                align: { value: "left" },
                baseline: { value: "top" },
                fill: { value: "white" },
                fontSize: { value: 10 },
                text: {
                  signal:
                    "!datum.children && datum.parent && datum.parent !== 'root' ?" +
                    " datum.rank + '. ' + datum.title : ''"
                },
                limit: { signal: "datum.x1 - datum.x0 - 8" }
              }
            }
          }
        ]
      };
  
      vegaEmbed("#treemapChart", spec, { actions: false, tooltip: vegaTooltipOptions })
        .then(() => console.log("treemap rendered"))
        .catch(err => console.error("treemap error:", err));
    }
  
    function populateGenres() {
      const map = new Map();
      allAnime.forEach(r => {
        (r.genreKeysArray || []).forEach((k, idx) => {
          const label = r.genresArray[idx];
          if (k && label && !map.has(k)) {
            map.set(k, label);
          }
        });
      });
  
      genreLabelMap = Object.fromEntries(map);
      const entries = [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  
      // main multi-select
      genreSelect.innerHTML = '<option value="">Any</option>';
      entries.forEach(([key, label]) => {
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = label;
        genreSelect.appendChild(opt);
      });
  
      // treemap selects
      [treemapGenre1, treemapGenre2, treemapGenre3].forEach(sel => {
        sel.innerHTML = "";
        entries.forEach(([key, label]) => {
          const opt = document.createElement("option");
          opt.value = key;
          opt.textContent = label;
          sel.appendChild(opt);
        });
      });
  
      const keySet = new Set(entries.map(([k]) => k));
      treemapGenre1.value = keySet.has("action") ? "action" : (entries[0]?.[0] || "");
      treemapGenre2.value = keySet.has("romance") ? "romance" : (entries[1]?.[0] || treemapGenre1.value);
      treemapGenre3.value = keySet.has("comedy") ? "comedy" : (entries[2]?.[0] || treemapGenre2.value || treemapGenre1.value);
    }
  
    function applyFilters() {
      if (!allAnime.length) return;
  
      let treemapRows = [...allAnime];   // filters for treemap
      let rows = [...allAnime];          // search and filter fror everything else
  
      const term = searchInput.value.trim().toLowerCase();
      const selectedGenres = Array.from(genreSelect.selectedOptions)
        .map(o => o.value)
        .filter(Boolean);
      const typeTerm = typeSelect.value.trim().toLowerCase();
      const maxEpVal = maxEpisodesInput.value.trim();
      const maxEp = maxEpVal ? Number(maxEpVal) : null;
  
      if (term) {
        rows = rows.filter(r => {
          const english = String(r.title_english || r.title || "").toLowerCase();
          const original = String(r.title || r.title_japanese || "").toLowerCase();
          return english.includes(term) || original.includes(term);
        });
      }
  
      function applyNonSearchFilters(arr) {
        let res = [...arr];
  
        if (selectedGenres.length) {
          res = res.filter(r =>
            selectedGenres.every(g => r.genreKeysArray.includes(g))
          );
        }
  
        if (typeTerm) {
          res = res.filter(r => String(r.type || "").toLowerCase() === typeTerm);
        }
  
        if (maxEp !== null && !Number.isNaN(maxEp)) {
          res = res.filter(r => {
            const ep = Number(r.episodes);
            if (Number.isNaN(ep)) return false;
            return ep <= maxEp;
          });
        }
  
        return res;
      }
  
      rows = applyNonSearchFilters(rows);
      treemapRows = applyNonSearchFilters(treemapRows);
  
      const sorted = sortByScore(rows);
      renderTable(sorted);
      renderRatingChart(sorted);
      renderBoxplot(sorted);
      renderScatter(sorted);
  
      const treemapSorted = sortByScore(treemapRows);
      renderTreemap(treemapSorted);
    }
  
    function loadData() {
      Papa.parse("anime.csv", {
        download: true,
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: result => {
          console.log(result.data.length);
  
          allAnime = result.data.map(r => {
            const rawGenres = r.genres
              ? String(r.genres).split(",").map(g => g.trim()).filter(Boolean)
              : [];
  
            const genresArray = [];
            const genreKeysArray = [];
  
            rawGenres.forEach(raw => {
              const cleaned = cleanGenre(raw);
              if (!cleaned) return;
              if (!genreKeysArray.includes(cleaned.key)) {
                genreKeysArray.push(cleaned.key);
                genresArray.push(cleaned.label);
              }
            });
  
            return {
              anime_id: r.anime_id,
              title: r.title,
              title_english: r.title_english,
              title_japanese: r.title_japanese,
              type: r.type,
              score: r.score,
              members: r.members,
              episodes: r.episodes,
              start_year: r.start_year,
              genresArray,
              genreKeysArray,
              demographicsArray: r.demographics
                ? String(r.demographics).split(",").map(d => d.trim()).filter(Boolean)
                : [],
              studiosArray: r.studios
                ? String(r.studios).split(",").map(s => s.trim()).filter(Boolean)
                : []
            };
          });
  
          console.log("First anime row:", allAnime[0]);
          populateGenres();
          applyFilters();
        },
        error: err => {
          console.error("Error loading CSV:", err);
          resultCount.textContent = "Error loading data.";
        }
      });
    }
  
    loadData();
  
    // live updating
    searchInput.addEventListener("input", applyFilters);
    genreSelect.addEventListener("change", applyFilters);
    typeSelect.addEventListener("change", applyFilters);
    maxEpisodesInput.addEventListener("input", applyFilters);
    treemapGenre1.addEventListener("change", applyFilters);
    treemapGenre2.addEventListener("change", applyFilters);
    treemapGenre3.addEventListener("change", applyFilters);
  })();
  