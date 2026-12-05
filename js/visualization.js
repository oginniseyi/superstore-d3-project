(function () {
  "use strict";

  var state = {
    region: "All",
    segment: "All",
    category: "All",
    subcategory: null,
    metric: "Sales"
  };

  var allData = [];
  var parseDate = d3.time.format("%Y-%m-%d").parse;
  var formatMonth = d3.time.format("%b %Y");
  var formatMoney = d3.format("$,.0f");
  var formatMoney1 = d3.format("$,.1f");
  var formatPct = d3.format(".1%");
  var formatInt = d3.format(",d");
  var tooltip = d3.select("#tooltip");

  d3.csv("data/superstore.csv", function (error, data) {
    if (error) {
      d3.selectAll(".chart").html('<div class="empty-note">The data file could not be loaded. Please serve this project through a web server or GitHub Pages.</div>');
      console.error(error);
      return;
    }

    data.forEach(function (d) {
      d.date = parseDate(d["Order Date"]);
      d.Sales = +d.Sales;
      d.Profit = +d.Profit;
    });
    allData = data;

    populateFilter("#regionFilter", uniqueValues(data, "Region"));
    populateFilter("#segmentFilter", uniqueValues(data, "Segment"));
    populateFilter("#categoryFilter", uniqueValues(data, "Category"));
    bindControls();
    updateAll();
    window.addEventListener("resize", debounce(updateAll, 120));
  });

  function uniqueValues(data, field) {
    return d3.set(data.map(function (d) { return d[field]; })).values().sort();
  }

  function populateFilter(selector, values) {
    d3.select(selector).selectAll("option.value-option")
      .data(values)
      .enter().append("option")
      .attr("class", "value-option")
      .attr("value", function (d) { return d; })
      .text(function (d) { return d; });
  }

  function bindControls() {
    d3.select("#regionFilter").on("change", function () { state.region = this.value; state.subcategory = null; updateAll(); });
    d3.select("#segmentFilter").on("change", function () { state.segment = this.value; state.subcategory = null; updateAll(); });
    d3.select("#categoryFilter").on("change", function () { state.category = this.value; state.subcategory = null; updateAll(); });
    d3.select("#resetFilters").on("click", function () {
      state.region = "All";
      state.segment = "All";
      state.category = "All";
      state.subcategory = null;
      state.metric = "Sales";
      d3.select("#regionFilter").property("value", "All");
      d3.select("#segmentFilter").property("value", "All");
      d3.select("#categoryFilter").property("value", "All");
      d3.selectAll(".toggle").classed("active", function () { return d3.select(this).attr("data-metric") === "Sales"; });
      updateAll();
    });
    d3.selectAll(".toggle").on("click", function () {
      state.metric = d3.select(this).attr("data-metric");
      d3.selectAll(".toggle").classed("active", false);
      d3.select(this).classed("active", true);
      drawTrend(filteredData());
    });
  }

  function baseFilteredData() {
    return allData.filter(function (d) {
      return (state.region === "All" || d.Region === state.region) &&
             (state.segment === "All" || d.Segment === state.segment) &&
             (state.category === "All" || d.Category === state.category);
    });
  }

  function filteredData() {
    var data = baseFilteredData();
    if (state.subcategory) {
      data = data.filter(function (d) { return d["Sub-Category"] === state.subcategory; });
    }
    return data;
  }

  function updateAll() {
    if (!allData.length) return;
    var base = baseFilteredData();
    var data = filteredData();
    updateKPIs(data);
    updateSelectionStatus();
    drawProfitBars(base);
    drawTrend(data);
    drawScatter(data);
  }

  function updateKPIs(data) {
    var sales = d3.sum(data, function (d) { return d.Sales; });
    var profit = d3.sum(data, function (d) { return d.Profit; });
    d3.select("#kpiSales").text(formatMoney(sales));
    d3.select("#kpiProfit").text(formatMoney(profit)).style("color", profit < 0 ? "#c55c3d" : "#17222b");
    d3.select("#kpiMargin").text(sales ? formatPct(profit / sales) : "—");
    d3.select("#kpiRows").text(formatInt(data.length));
  }

  function updateSelectionStatus() {
    var node = d3.select("#selectionStatus");
    if (state.subcategory) {
      node.html('<span class="selection-chip">Linked selection: ' + escapeHtml(state.subcategory) + ' · click its bar again to clear</span>');
    } else {
      node.text("Tip: click any sub-category bar to update the KPI, trend, and state/province views.");
    }
  }

  function aggregate(data, keyFn) {
    var map = {};
    data.forEach(function (d) {
      var key = keyFn(d);
      if (!map[key]) map[key] = { key: key, Sales: 0, Profit: 0, count: 0 };
      map[key].Sales += d.Sales;
      map[key].Profit += d.Profit;
      map[key].count += 1;
    });
    return d3.values(map);
  }

  function clearChart(selector) {
    d3.select(selector).selectAll("*").remove();
  }

  function drawProfitBars(data) {
    clearChart("#profitChart");
    var container = document.getElementById("profitChart");
    var outerWidth = Math.max(650, container.clientWidth || 1000);
    var margin = { top: 10, right: 72, bottom: 40, left: 118 };
    var width = outerWidth - margin.left - margin.right;
    var height = 390;

    var values = aggregate(data, function (d) { return d["Sub-Category"]; })
      .sort(function (a, b) { return b.Profit - a.Profit; });
    if (!values.length) return emptyChart("#profitChart", "No records match the current filters.");

    var minProfit = Math.min(0, d3.min(values, function (d) { return d.Profit; }));
    var maxProfit = Math.max(0, d3.max(values, function (d) { return d.Profit; }));
    var pad = (maxProfit - minProfit) * .04 || 1;
    var x = d3.scale.linear().domain([minProfit - pad, maxProfit + pad]).range([0, width]);
    var y = d3.scale.ordinal().domain(values.map(function (d) { return d.key; })).rangeBands([0, height], .20);

    var svg = d3.select("#profitChart").append("svg")
      .attr("viewBox", "0 0 " + outerWidth + " " + (height + margin.top + margin.bottom))
      .attr("role", "img")
      .attr("aria-label", "Profit by product sub-category")
      .append("g").attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    var xAxis = d3.svg.axis().scale(x).orient("bottom").ticks(7).tickFormat(shortCurrency);
    var yAxis = d3.svg.axis().scale(y).orient("left").tickSize(0);

    svg.append("g").attr("class", "grid").attr("transform", "translate(0," + height + ")")
      .call(d3.svg.axis().scale(x).orient("bottom").ticks(7).tickSize(-height).tickFormat(""));
    svg.append("line").attr("class", "zero-line").attr("x1", x(0)).attr("x2", x(0)).attr("y1", 0).attr("y2", height);
    svg.append("g").attr("class", "axis y-axis").call(yAxis);
    svg.append("g").attr("class", "axis x-axis").attr("transform", "translate(0," + height + ")").call(xAxis);
    svg.append("text").attr("class", "axis-label").attr("x", width / 2).attr("y", height + 36).attr("text-anchor", "middle").text("Profit ($)");

    var bars = svg.selectAll("rect.bar").data(values, function (d) { return d.key; });
    bars.enter().append("rect")
      .attr("class", "bar")
      .attr("x", x(0))
      .attr("y", function (d) { return y(d.key); })
      .attr("height", y.rangeBand())
      .attr("width", 0)
      .attr("rx", 2)
      .style("fill", function (d) { return d.Profit >= 0 ? "#207f86" : "#c55c3d"; })
      .style("stroke", function (d) { return state.subcategory === d.key ? "#17222b" : "none"; })
      .style("stroke-width", function (d) { return state.subcategory === d.key ? 2 : 0; })
      .on("mouseover", function (d) {
        showTooltip('<strong>' + escapeHtml(d.key) + '</strong>' +
          '<span class="muted">Sales:</span> ' + formatMoney1(d.Sales) + '<br>' +
          '<span class="muted">Profit:</span> ' + formatMoney1(d.Profit) + '<br>' +
          '<span class="muted">Margin:</span> ' + (d.Sales ? formatPct(d.Profit / d.Sales) : "—") + '<br>' +
          '<span class="muted">Records:</span> ' + formatInt(d.count));
      })
      .on("mousemove", moveTooltip)
      .on("mouseout", hideTooltip)
      .on("click", function (d) {
        state.subcategory = state.subcategory === d.key ? null : d.key;
        updateAll();
      })
      .transition().duration(420)
      .attr("x", function (d) { return x(Math.min(0, d.Profit)); })
      .attr("width", function (d) { return Math.abs(x(d.Profit) - x(0)); });

    svg.selectAll("text.value-label").data(values).enter().append("text")
      .attr("class", "value-label")
      .attr("x", function (d) { return d.Profit >= 0 ? x(d.Profit) + 5 : x(d.Profit) - 5; })
      .attr("y", function (d) { return y(d.key) + y.rangeBand() / 2 + 4; })
      .attr("text-anchor", function (d) { return d.Profit >= 0 ? "start" : "end"; })
      .style("font-size", "10px")
      .style("font-weight", "700")
      .style("fill", "#61717e")
      .text(function (d) { return shortCurrency(d.Profit); });
  }

  function drawTrend(data) {
    clearChart("#trendChart");
    var container = document.getElementById("trendChart");
    var outerWidth = Math.max(480, container.clientWidth || 650);
    var outerHeight = 360;
    var margin = { top: 14, right: 22, bottom: 52, left: 72 };
    var width = outerWidth - margin.left - margin.right;
    var height = outerHeight - margin.top - margin.bottom;
    if (!data.length) return emptyChart("#trendChart", "No records match the current filters.");

    var monthMap = {};
    data.forEach(function (d) {
      var month = d3.time.month.floor(d.date);
      var key = +month;
      if (!monthMap[key]) monthMap[key] = { date: month, Sales: 0, Profit: 0 };
      monthMap[key].Sales += d.Sales;
      monthMap[key].Profit += d.Profit;
    });
    var values = d3.values(monthMap).sort(function (a, b) { return a.date - b.date; });
    var metric = state.metric;
    var extent = d3.extent(values, function (d) { return d[metric]; });
    var minY = Math.min(0, extent[0]);
    var maxY = Math.max(0, extent[1]);
    var pad = (maxY - minY) * .08 || 1;

    var x = d3.time.scale().domain(d3.extent(values, function (d) { return d.date; })).range([0, width]);
    var y = d3.scale.linear().domain([minY - (minY < 0 ? pad : 0), maxY + pad]).nice().range([height, 0]);
    var line = d3.svg.line().x(function (d) { return x(d.date); }).y(function (d) { return y(d[metric]); });

    var svg = d3.select("#trendChart").append("svg")
      .attr("viewBox", "0 0 " + outerWidth + " " + outerHeight)
      .append("g").attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    svg.append("g").attr("class", "grid")
      .call(d3.svg.axis().scale(y).orient("left").ticks(6).tickSize(-width).tickFormat(""));
    var xAxis = d3.svg.axis().scale(x).orient("bottom").ticks(d3.time.months, 6).tickFormat(d3.time.format("%b '%y"));
    var yAxis = d3.svg.axis().scale(y).orient("left").ticks(6).tickFormat(shortCurrency);
    svg.append("g").attr("class", "axis x-axis").attr("transform", "translate(0," + height + ")").call(xAxis)
      .selectAll("text").attr("transform", "rotate(-28)").style("text-anchor", "end");
    svg.append("g").attr("class", "axis y-axis").call(yAxis);
    if (minY < 0) svg.append("line").attr("class", "zero-line").attr("x1", 0).attr("x2", width).attr("y1", y(0)).attr("y2", y(0));

    svg.append("path").datum(values).attr("class", "line-series").attr("d", line);
    svg.selectAll("circle.month-point").data(values).enter().append("circle")
      .attr("class", "month-point")
      .attr("cx", function (d) { return x(d.date); })
      .attr("cy", function (d) { return y(d[metric]); })
      .attr("r", 3)
      .on("mouseover", function (d) {
        showTooltip('<strong>' + formatMonth(d.date) + '</strong><span class="muted">' + metric + ':</span> ' + formatMoney1(d[metric]));
      }).on("mousemove", moveTooltip).on("mouseout", hideTooltip);
    svg.append("text").attr("class", "axis-label").attr("transform", "rotate(-90)")
      .attr("x", -height / 2).attr("y", -55).attr("text-anchor", "middle").text(metric + " ($)");
  }

  function drawScatter(data) {
    clearChart("#scatterChart");
    var container = document.getElementById("scatterChart");
    var outerWidth = Math.max(480, container.clientWidth || 580);
    var outerHeight = 360;
    var margin = { top: 14, right: 24, bottom: 52, left: 72 };
    var width = outerWidth - margin.left - margin.right;
    var height = outerHeight - margin.top - margin.bottom;
    if (!data.length) return emptyChart("#scatterChart", "No records match the current filters.");

    var values = aggregate(data, function (d) { return d["State/Province"]; });
    var xMax = d3.max(values, function (d) { return d.Sales; }) || 1;
    var pExtent = d3.extent(values, function (d) { return d.Profit; });
    var pMin = Math.min(0, pExtent[0]), pMax = Math.max(0, pExtent[1]);
    var pPad = (pMax - pMin) * .08 || 1;
    var x = d3.scale.linear().domain([0, xMax * 1.08]).nice().range([0, width]);
    var y = d3.scale.linear().domain([pMin - (pMin < 0 ? pPad : 0), pMax + pPad]).nice().range([height, 0]);

    var svg = d3.select("#scatterChart").append("svg")
      .attr("viewBox", "0 0 " + outerWidth + " " + outerHeight)
      .append("g").attr("transform", "translate(" + margin.left + "," + margin.top + ")");
    svg.append("g").attr("class", "grid")
      .call(d3.svg.axis().scale(y).orient("left").ticks(6).tickSize(-width).tickFormat(""));
    svg.append("g").attr("class", "axis x-axis").attr("transform", "translate(0," + height + ")")
      .call(d3.svg.axis().scale(x).orient("bottom").ticks(5).tickFormat(shortCurrency));
    svg.append("g").attr("class", "axis y-axis")
      .call(d3.svg.axis().scale(y).orient("left").ticks(6).tickFormat(shortCurrency));
    svg.append("line").attr("class", "zero-line").attr("x1", 0).attr("x2", width).attr("y1", y(0)).attr("y2", y(0));

    svg.selectAll("circle.point").data(values).enter().append("circle")
      .attr("class", "point")
      .attr("cx", function (d) { return x(d.Sales); })
      .attr("cy", function (d) { return y(d.Profit); })
      .attr("r", 5.2)
      .style("fill", function (d) { return d.Profit >= 0 ? "#207f86" : "#c55c3d"; })
      .style("opacity", .83)
      .on("mouseover", function (d) {
        showTooltip('<strong>' + escapeHtml(d.key) + '</strong>' +
          '<span class="muted">Sales:</span> ' + formatMoney1(d.Sales) + '<br>' +
          '<span class="muted">Profit:</span> ' + formatMoney1(d.Profit) + '<br>' +
          '<span class="muted">Margin:</span> ' + (d.Sales ? formatPct(d.Profit / d.Sales) : "—"));
      }).on("mousemove", moveTooltip).on("mouseout", hideTooltip);

    var labels = values.slice().sort(function (a, b) { return b.Sales - a.Sales; }).slice(0, 6);
    svg.selectAll("text.state-label").data(labels).enter().append("text")
      .attr("class", "state-label")
      .attr("x", function (d) { return x(d.Sales) + 6; })
      .attr("y", function (d) { return y(d.Profit) - 6; })
      .text(function (d) { return d.key; });

    svg.append("text").attr("class", "axis-label").attr("x", width / 2).attr("y", height + 42).attr("text-anchor", "middle").text("Sales ($)");
    svg.append("text").attr("class", "axis-label").attr("transform", "rotate(-90)")
      .attr("x", -height / 2).attr("y", -55).attr("text-anchor", "middle").text("Profit ($)");
  }

  function shortCurrency(v) {
    var sign = v < 0 ? "−" : "";
    var a = Math.abs(v);
    if (a >= 1000000) return sign + "$" + d3.format(".1f")(a / 1000000) + "M";
    if (a >= 1000) return sign + "$" + d3.format(".0f")(a / 1000) + "K";
    return sign + "$" + d3.format(".0f")(a);
  }

  function showTooltip(html) {
    tooltip.html(html).style("opacity", 1).attr("aria-hidden", "false");
    moveTooltip();
  }
  function moveTooltip() {
    var e = d3.event;
    if (!e) return;
    var left = Math.min(window.innerWidth - 255, e.clientX + 14);
    var top = Math.min(window.innerHeight - 130, e.clientY + 14);
    tooltip.style("left", left + "px").style("top", top + "px");
  }
  function hideTooltip() { tooltip.style("opacity", 0).attr("aria-hidden", "true"); }
  function emptyChart(selector, message) { d3.select(selector).html('<div class="empty-note">' + escapeHtml(message) + '</div>'); }
  function escapeHtml(s) { return String(s).replace(/[&<>'"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]; }); }
  function debounce(fn, wait) { var t; return function () { clearTimeout(t); t = setTimeout(fn, wait); }; }
}());
