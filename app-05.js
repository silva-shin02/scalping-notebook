function Calendar(_ref60) {
  var year = _ref60.year,
    month = _ref60.month,
    data = _ref60.data,
    onSelect = _ref60.onSelect,
    save = _ref60.save;
  var _useState147 = useState(null),
    _useState148 = _slicedToArray(_useState147, 2),
    hovered = _useState148[0],
    setHovered = _useState148[1],
    _useState149 = useState(null),
    _useState150 = _slicedToArray(_useState149, 2),
    tapped = _useState150[0],
    setTapped = _useState150[1];
  var today = todayStr();
  var dim = new Date(year, month + 1, 0).getDate(),
    _jsFirstDow = new Date(year, month, 1).getDay(),
    sd = (_jsFirstDow + 6) % 7; 
  var cells = [].concat(_toConsumableArray(Array(sd).fill(0)), _toConsumableArray(Array.from({
    length: dim
  }, function (_, i) {
    return i + 1;
  })));
  while (cells.length % 7) cells.push(0);
  
  var DAYS_JP_MON = ["\u6708", "\u706B", "\u6C34", "\u6728", "\u91D1", "\u571F", "\u65E5"];
  
  var eventCategories = (data && data.custom && Array.isArray(data.custom.eventCategories) && data.custom.eventCategories.length > 0)
    ? data.custom.eventCategories
    : [{ id: "evcat_other", name: "\u305D\u306E\u4ED6", color: "#6366F1" }];
  
  var _usQA = useState(null), _usQAS = _slicedToArray(_usQA, 2),
      quickAdd = _usQAS[0], setQuickAdd = _usQAS[1];
  useModalBack(quickAdd != null, function(){
    var doClose = function(){ setQuickAdd(null); };
    if (window.__snEditingGuard && typeof window.__snEditingGuard.canLeave === "function") {
      window.__snEditingGuard.canLeave(doClose);
    } else { doClose(); }
  }, "cal-quick-add");
  var _usCMG = useState(false), _usCMGS = _slicedToArray(_usCMG, 2),
      catMgmtOpen = _usCMGS[0], setCatMgmtOpen = _usCMGS[1];
  useModalBack(catMgmtOpen, function(){ setCatMgmtOpen(false); }, "cal-cat-mgmt");
  var stockHasContent = function stockHasContent(k) {
    var c = data.charts[k];
    return c && (c.chartImg || c.macroLocal || c.flowCodes && c.flowCodes.length || (c.stockTags && c.stockTags.length || c.chartShapeTags && c.chartShapeTags.length) || c.signals && c.signals.length || (c.chartMemoHtml && c.chartMemoHtml.length > 0) || c.chartMemo && (_hasText(c.chartMemo.text) || c.chartMemo.images && c.chartMemo.images.length));
  };
  
  var eventsByDate = useMemo(function() {
    var m = {};
    if (!data || !data.trades) { _snAddAutoHolidayEvents(m, data); return m; }
    Object.keys(data.trades).forEach(function(dt) {
      var dd = data.trades[dt];
      if (!dd || !Array.isArray(dd.events)) return;
      dd.events.forEach(function(ev) {
        if (!ev || ev._deleted) return;

        if (!m[dt]) m[dt] = [];
        m[dt].push(ev);
        
        if (ev.endDate && ev.endDate > dt) {
          try {
            var s = new Date(dt + "T00:00");
            var e = new Date(ev.endDate + "T00:00");
            for (var d2 = new Date(s.getTime() + 86400000); d2 <= e; d2 = new Date(d2.getTime() + 86400000)) {
              var k2 = d2.getFullYear() + "-" + String(d2.getMonth() + 1).padStart(2, "0") + "-" + String(d2.getDate()).padStart(2, "0");
              if (!m[k2]) m[k2] = [];
              m[k2].push(ev);
            }
          } catch(e2){}
        }
      });
    });
    
    
    
    var _timeKey = function(ev) {
      if (!ev) return 99999;
      
      if (ev.allDay) return -1;
      var t = ev.startTime || "";
      var mm = /^(\d{1,2}):(\d{2})/.exec(t);
      if (!mm) return -1; 
      return parseInt(mm[1], 10) * 60 + parseInt(mm[2], 10);
    };
    _snAddAutoHolidayEvents(m, data);   // 手入力イベントを集めた後に足す＝同じ日に手入力の祝日があれば自動ぶんは出さない 2026-08-12f
    Object.keys(m).forEach(function(dt) {
      m[dt].sort(function(a, b) {
        var ta = _timeKey(a), tb = _timeKey(b);
        if (ta !== tb) return ta - tb;
        var ia = (a && a.id) || 0;
        var ib = (b && b.id) || 0;
        if (ia < ib) return -1;
        if (ia > ib) return 1;
        return 0;
      });
    });
    return m;
  }, [data && data.trades]);
  
  // 2026-08-17 日次バッジを想定損益（1000株換算）基準へ。旧＝signal.realizedPnlだけを見ていたので、
  //   実現損益が未記録の日は「エントリーしたのに0円・グレードD」で出ていた（item.pnlも拾っていなかった）。
  //   集計は_snDailyPnlMapへ一本化＝ホームの4チップ・📊今月の損益パネルと必ず同じ数字になる。
  //   グレードも実額スケール(_profitGradeFromPnlReal)→通常スケール(_profitGradeFromPnl)へ。想定損益は1000株換算なので帯が10倍ずれていた。
  var gradeByDate = useMemo(function() {
    var m = _snDailyPnlMap(data), result = {};
    Object.keys(m).forEach(function(dt) {
      var e = m[dt];
      if (e.final == null) return;
      result[dt] = { grade: _profitGradeFromPnl(e.final, e.finalCnt), sum: e.final, cnt: e.finalCnt,
        real: e.realCnt > 0 ? e.real : null, realRaw: e.realCnt > 0 ? e.realRaw : null };
    });
    return result;
  }, [data]);
  var vapUnsetByDate = useMemo(function() {   // VAP未設定の記録がある日（カレンダーに⚡印）2026-10-04
    var m = _snDailyPnlMap(data), r = {};
    Object.keys(m).forEach(function(dt) { if (m[dt].vapUnset) r[dt] = { n: m[dt].vapUnset, uki: m[dt].vapUnsetUki || 0 }; });
    return r;
  }, [data]);
  var monthAgg = useMemo(function() {
    return _snMonthPnlAgg(data, year, month);
  }, [data, year, month]);
  
  var calHolidaySet = useMemo(function() {
    return _buildHolidayDateSet(data && data.trades, data && data.custom && data.custom.eventCategories);
  }, [data && data.trades, data && data.custom && data.custom.eventCategories]);
  var grid = React.createElement("div", {
    onMouseLeave: IS_TOUCH ? undefined : function () {
      return setHovered(null);
    }
  }, React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(7,1fr)",
      gap: 2,
      marginBottom: 4
    }
  }, DAYS_JP_MON.map(function (d) {
    return React.createElement("div", {
      key: d,
      style: {
        textAlign: "center",
        fontSize: 12,
        fontWeight: 700,
        padding: "4px 0",
        color: d === "\u65E5" ? "#C0392B" : d === "\u571F" ? "#2874A6" : "#999"
      }
    }, d);
  })), React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(7,1fr)",
      gap: 2
    }
  }, cells.map(function (d, i) {
    if (!d) return React.createElement("div", {
      key: "e" + i,
      style: {
        background: "#fafaf8",
        borderRadius: 6,
        height: 130
      }
    });
    var key = dateFmt(year, month, d);
    var dayEvents = (eventsByDate && eventsByDate[key]) || [];
    var hasEvents = dayEvents.length > 0;
    
    var jsDow = new Date(year, month, d).getDay();
    var monDow = (jsDow + 6) % 7;
    var isHov = !IS_TOUCH && hovered === key;
    var isTap = tapped === key;
    var isToday = key === today;
    // 2026-08-17h セルのレイアウト刷新（案A+C・「損益は上」）: ①背景を損益で淡く着色（_SN_HEAT）
    //   ②日付行から金額を追い出し、その下の【損益帯】に想定・実現・1000株換算をまとめる＝日付行が空くぶん予定バーが1件多く入る。
    var _gd = gradeByDate[key];
    var _heat = _gd ? (_SN_HEAT[_gd.grade] || null) : null;
    return React.createElement("div", {
      key: "c" + i,
      className: "cal-cell",
      onClick: function onClick() {
        return setTapped(function (p) {
          return p === key ? null : key;
        });
      },
      onMouseEnter: IS_TOUCH ? undefined : function () {
        return setHovered(key);
      },
      style: {
        position: "relative",
        // ヒートマップはホバー/タップより弱い＝操作中の反応を潰さない。今日は背景を取り合わないよう**内側リング**で示す
        //   （旧: 今日は背景#E0F4FF。ヒートマップと同時には出せないため、記録のある今日は色が消えていた）
        background: isHov ? "#F0F4FF" : isTap ? "#EEF2FF" : (_heat || (isToday ? "#E0F4FF" : "#fff")),
        border: "1px solid " + (isHov ? "#6366F1" : isTap ? "#6366F1" : isToday ? "#7DBFDC" : "#e0ddd6"),
        boxShadow: (isToday && !isHov && !isTap && _heat) ? "inset 0 0 0 2px #7DBFDC" : "none",
        borderRadius: 8,
        padding: "4px 4px 4px 4px",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        gap: 1,
        height: 130,
        boxSizing: "border-box",
        overflow: "hidden",
        transition: "background .1s,border-color .1s"
      }
    },
      React.createElement("div", {
        style: { display: "flex", alignItems: "center", justifyContent: "space-between", lineHeight: 1.3 }
      },
        React.createElement("div", {
          style: { display: "flex", alignItems: "center", gap: 3 }
        },
          React.createElement("div", {
            className: "cal-date",
            style: {
              fontSize: 13,
              fontWeight: 700,
              color: monDow === 6 ? "#C0392B" : monDow === 5 ? "#2874A6" : "#1a1a1a"
            }
          }, d),
          // 記録が無い営業日のZバッジだけ日付行に残す（この日は損益帯そのものが出ないため）
          (!_gd && monDow < 5 && !calHolidaySet[key] && key <= today) ? (function() {
            var _zs = _GRADE_STYLE.Z;
            return React.createElement("span", {
              title: "取引なし",
              style: {
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 16, height: 16, borderRadius: "50%",
                background: _zs.bg, color: _zs.color,
                border: "1.5px solid " + _zs.border,
                fontWeight: 800, fontSize: 10, lineHeight: 1, flexShrink: 0
              }
            }, "Z");
          })() : null,
          (function() { var _xc = _elDayExclCount(data, key); return _xc > 0 ? _elExclDot(_xc, { width: 8, height: 8 }) : null; })(),
          (function() { var _bm = _elBigAvoidDayMap(data)[key]; return _bm ? _elBigAvoidMark(_bm.n, "危機一髪 " + _bm.n + "件（" + Object.keys(_bm.by).join("・") + "）") : null; })(),   // 2026-11-29
          (function() { var _cc = _elDayCollCount(data, key); return _cc > 0 ? _elCollDot(_cc, { width: 8, height: 8 }) : null; })(),
          vapUnsetByDate[key] ? React.createElement("span", { title: "VAP未設定の記録が " + vapUnsetByDate[key].n + "件" + (vapUnsetByDate[key].uki ? "（うち浮き足加算〇 " + vapUnsetByDate[key].uki + "件）" : "") + "あります。金額に入っていません。日別ページで開いてVAP値を入れてください", style: { fontSize: 10, lineHeight: 1, cursor: "help" } }, "⚡") : null
        ),
        React.createElement("button", {
          onClick: function(e) {
            e.stopPropagation();
            setQuickAdd({
              date: key,
              id: "new",
              title: "",
              allDay: true,
              startTime: "",
              endTime: "",
              endDate: "",
              contentHtml: "",
              categoryId: (eventCategories[0] && eventCategories[0].id) || ""
            });
          },
          title: "この日に予定を追加",
          style: {
            width: 18, height: 18, borderRadius: "50%",
            background: isHov ? "#6366F1" : "rgba(99,102,241,0.18)",
            color: isHov ? "#fff" : "#6366F1",
            border: "none", fontSize: 12, fontWeight: 700, lineHeight: 1,
            cursor: "pointer", padding: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            opacity: IS_TOUCH ? 0.85 : (isHov ? 1 : 0.55)
          }
        }, "+")
      ),

      // 【損益帯】2026-08-17h: グレード・想定損益・実現(実額)・1000株換算を1行にまとめてセル上部へ固定（ユーザー決定「損益は上」）。
      //   日付行から金額を追い出したので予定バーが1件ぶん多く入る。**記録のある日だけ**出す＝無い日は縦を1pxも食わない。
      //   ⚠️金額の丸めは k 表記で統一（2026-11-26 1万円未満も k・3,000円＝3k）。背景のヒートマップと同じ _gd.grade を見ているので、色と数字が食い違わない。
      //   ⚠️想定損益＝記録から計算した値（見送りの仮想も含む）。「実」だけが実際に約定した額。
      _gd ? (function() {
        var _gs = _GRADE_STYLE[_gd.grade] || _GRADE_STYLE.Z;
        var _k = function(v) { return (v > 0 ? "+" : "") + (v ? ((Math.round(v / 100) / 10) + "k") : "0"); };
        return React.createElement("div", {
          title: "想定損益グレード: " + _gd.grade + " (" + (_GRADE_DESC[_gd.grade] || "") + ")\n想定損益: " + _snYen(_gd.sum) + "（1000株換算・" + _gd.cnt + "件）"
            + (_gd.real != null ? "\n実現損益: 実額 " + _snYen(_gd.realRaw) + " / 1000株換算 " + _snYen(_gd.real) : "\n実現損益: 未記録"),
          style: { display: "flex", alignItems: "center", gap: 3, marginTop: 1, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden" }
        },
          React.createElement("span", {
            style: {
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: 16, height: 16, borderRadius: "50%",
              background: _gs.bg, color: _gs.color,
              border: "1.5px solid " + _gs.border,
              fontWeight: 800, fontSize: 10, lineHeight: 1, flexShrink: 0
            }
          }, _gd.grade),
          React.createElement("span", { style: { fontSize: 10, fontWeight: 800, color: _snPnlCol(_gd.sum), flexShrink: 0 } }, _k(_gd.sum)),
          _gd.real != null ? React.createElement(React.Fragment, null,
            React.createElement("span", { style: { fontSize: 8.5, color: "#94A3B8", fontWeight: 700, marginLeft: 2, flexShrink: 0 } }, "実"),
            React.createElement("span", { style: { fontSize: 9, fontWeight: 700, color: _snPnlCol(_gd.realRaw), flexShrink: 0 } }, _k(_gd.realRaw)),
            React.createElement("span", { style: { fontSize: 8, color: "#B9B3AA", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" } },
              "(1000株", React.createElement("span", { style: { color: _snPnlCol(_gd.real), marginLeft: 1 } }, _k(_gd.real)), ")")) : null);
      })() : null,

      hasEvents && React.createElement("div", {
        style: { display: "flex", flexDirection: "column", gap: 2, marginTop: 2 }
      },
        // 2026-08-17h 4→5件。日付行から金額を損益帯へ移して1行ぶん空いたので上限を上げた（実測: 損益帯あり＋予定5件でも130pxに収まる）。
        //   ⚠️これは**縦の空きではなく件数の上限**なので、レイアウトを詰めただけでは自動で増えない。ここを直さないと空いたぶんが無駄になる。
        dayEvents.slice(0, 5).map(function(ev, ei) {
          
          
          var label = ev.title || (ev.contentHtml ? stripHtml(ev.contentHtml) : (ev.content || "(\u7121\u984C)"));
          var bg = getEventColor(ev, eventCategories);
          var prefix = (ev.allDay === false && ev.startTime) ? (ev.startTime + " ") : "";
          return React.createElement("div", {
            key: ev.id != null ? ev.id : ei,
            style: {
              fontSize: 9.5, color: "#fff", background: bg,
              padding: "2px 4px", borderRadius: 3, lineHeight: 1.3,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              maxWidth: "100%", flexShrink: 0
            },
            title: (ev.title || "") + (prefix ? " (" + prefix.trim() + ")" : "")
          }, prefix + label);
        }),
        dayEvents.length > 5 && React.createElement("div", {
          style: { fontSize: 9, color: "#6366F1", fontWeight: 600 }
        }, "+", dayEvents.length - 5, " \u4EF6")
      )
    );
  })), React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      justifyContent: "center",
      marginTop: 10,
      fontSize: 11,
      color: "#888",
      flexWrap: "wrap"
    }
  },
    eventCategories.map(function(c) {
      return React.createElement("span", {
        key: c.id,
        style: {
          display: "inline-flex", alignItems: "center", gap: 4
        }
      },
        React.createElement("span", {
          style: { width: 8, height: 8, borderRadius: 2, background: c.color }
        }),
        c.name
      );
    }),
    React.createElement("button", {
      onClick: function(){ setCatMgmtOpen(true); },
      style: {
        marginLeft: 6, padding: "2px 8px", fontSize: 10, fontWeight: 600,
        background: "#fff", color: "#666", border: "1px solid #ccc",
        borderRadius: 4, cursor: "pointer"
      }
    }, "\u2699 \u30AB\u30C6\u30B4\u30EA\u7BA1\u7406")
  ));

  
  var hoverPreview = !IS_TOUCH && (hovered ? React.createElement("div", {
    style: {
      marginTop: 12,
      background: "#fff",
      border: "2px solid #6366F1",
      borderRadius: 12,
      padding: "16px 18px",
      boxShadow: "0 4px 24px rgba(99,102,241,.18)",
      maxHeight: "calc(100vh - 340px)",
      minHeight: 120,
      overflowY: "auto"
    }
  }, React.createElement(CalendarPreview, {
    date: hovered,
    data: data,
    save: save
  })) : React.createElement(_SnMonthPnlPanel, { agg: monthAgg, year: year, month: month }));   // 2026-08-17 \u672A\u30DB\u30D0\u30FC\u6642\u306E\u67A0\u3092\uD83D\uDCCA\u4ECA\u6708\u306E\u640D\u76CA\u65E9\u898B\u3078\uFF08\u65E7\uFF1D\u300C\u65E5\u4ED8\u306B\u30AB\u30FC\u30BD\u30EB\u3092\u2026\u300D\u306E\u6848\u5185\u3060\u3051\u306E\u6B7B\u306B\u30B9\u30DA\u30FC\u30B9\uFF09\u3002\u30DB\u30D0\u30FC\u6642\u306ECalendarPreview\u306F\u4E0D\u5909

  
  var bottomSheet = tapped && ReactDOM.createPortal(React.createElement("div", {
    onClick: function onClick() {
      return setTapped(null);
    },
    style: {
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.5)",
      zIndex: 5000,
      display: "flex",
      alignItems: "flex-end"
    }
  }, React.createElement("div", {
    onClick: function onClick(e) {
      return e.stopPropagation();
    },
    style: {
      width: "100%",
      maxWidth: _SN_PAGE_MAXW,
      margin: "0 auto",
      maxHeight: "88vh",
      overflowY: "auto",
      background: "#fff",
      borderRadius: "16px 16px 0 0",
      paddingBottom: "env(safe-area-inset-bottom,0)"
    }
  }, React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "14px 16px 10px",
      borderBottom: "1px solid #f0eeea",
      position: "sticky",
      top: 0,
      background: "#fff",
      zIndex: 1
    }
  }, React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 700
    }
  }, tapped, "\uFF08", DAYS_JP[new Date(tapped + "T00:00:00").getDay()], "\uFF09"), React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, React.createElement("button", {
    onClick: function onClick() {
      onSelect(tapped);
      setTapped(null);
    },
    style: {
      padding: "10px 20px",
      background: "#1a1a1a",
      color: "#fff",
      border: "none",
      borderRadius: 8,
      cursor: "pointer",
      fontWeight: 700,
      fontSize: 14
    }
  }, "\u3053\u306E\u65E5\u3092\u958B\u304F \u2192"), React.createElement("button", {
    onClick: function onClick() {
      return setTapped(null);
    },
    style: {
      padding: "10px 14px",
      background: "#f5f4f0",
      border: "1px solid #ddd",
      borderRadius: 8,
      cursor: "pointer",
      fontSize: 18,
      lineHeight: 1
    }
  }, "\u2715"))), React.createElement("div", {
    style: {
      padding: "12px 16px 24px"
    }
  }, React.createElement(CalendarPreview, {
    date: tapped,
    data: data,
    save: save
  })))), document.body);
  
  var quickAddModal = quickAdd != null && React.createElement("div", {
    onClick: function(){
      var doClose = function(){ setQuickAdd(null); };
      if (window.__snEditingGuard && typeof window.__snEditingGuard.canLeave === "function") {
        window.__snEditingGuard.canLeave(doClose);
      } else { doClose(); }
    },
    style: {
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
      zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center",
      padding: 16
    }
  }, React.createElement("div", {
    onClick: function(e){ e.stopPropagation(); },
    style: {
      background: "#fff", borderRadius: 12,
      maxWidth: 520, width: "100%", maxHeight: "90vh",
      display: "flex", flexDirection: "column"
    }
  },
    React.createElement("div", {
      style: {
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px", borderBottom: "1px solid #e0ddd6", flexShrink: 0
      }
    },
      React.createElement("span", {
        style: { fontSize: 14, fontWeight: 700 }
      }, "\uD83D\uDCC5 ", quickAdd.date, " \u306B\u4E88\u5B9A\u3092\u8FFD\u52A0"),
      React.createElement("button", {
        onClick: function(){
          var doClose = function(){ setQuickAdd(null); };
          if (window.__snEditingGuard && typeof window.__snEditingGuard.canLeave === "function") {
            window.__snEditingGuard.canLeave(doClose);
          } else { doClose(); }
        },
        style: {
          padding: "6px 14px", fontSize: 13, fontWeight: 600,
          background: "#f5f4f0", color: "#555", border: "1px solid #ccc",
          borderRadius: 6, cursor: "pointer"
        }
      }, "\u30AD\u30E3\u30F3\u30BB\u30EB")
    ),
    React.createElement("div", {
      style: { padding: "12px 16px", display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }
    },
      
      React.createElement("div", null,
        React.createElement("div", { style: { fontSize: 11, color: "#888", fontWeight: 600, marginBottom: 4 } }, "\u30BF\u30A4\u30C8\u30EB"),
        React.createElement(FastInput, {
          type: "text",
          "data-fi-key": "quickAddTitle",
          value: quickAdd.title,
          onChange: function(v){ setQuickAdd(function(p){ return _objectSpread(_objectSpread({}, p), {}, { title: v }); }); },
          autoFocus: true,
          placeholder: "\u4F8B: \u30C8\u30E8\u30BF\u6C7A\u7B97\u767A\u8868 / FOMC \u306A\u3069",
          style: {
            width: "100%", fontSize: 14, padding: "8px 10px",
            border: "1px solid #ccc", borderRadius: 6, boxSizing: "border-box"
          }
        })
      ),
      
      React.createElement("div", null,
        React.createElement("div", {
          style: { fontSize: 11, color: "#888", fontWeight: 600, marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }
        }, "\u30AB\u30C6\u30B4\u30EA",
          React.createElement("button", {
            onClick: function(){ setCatMgmtOpen(true); },
            style: {
              fontSize: 10, padding: "1px 6px", background: "#fff",
              border: "1px solid #ccc", borderRadius: 3, cursor: "pointer", color: "#666"
            }
          }, "\u2699 \u7BA1\u7406")
        ),
        React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6 } },
          eventCategories.map(function(c) {
            var on = quickAdd.categoryId === c.id;
            return React.createElement("button", {
              key: c.id,
              onClick: function(){ setQuickAdd(function(p){ return _objectSpread(_objectSpread({}, p), {}, { categoryId: c.id }); }); },
              style: {
                padding: "5px 10px", fontSize: 12, fontWeight: 600,
                background: on ? c.color : "#fff",
                color: on ? "#fff" : "#444",
                border: "1px solid " + (on ? c.color : "#ddd"),
                borderRadius: 5, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 4
              }
            },
              React.createElement("span", {
                style: { width: 8, height: 8, borderRadius: 2, background: on ? "#fff" : c.color, opacity: on ? 0.9 : 1 }
              }),
              c.name
            );
          })
        )
      ),
      
      React.createElement("div", null,
        React.createElement("div", {
          style: { fontSize: 11, color: "#888", fontWeight: 600, marginBottom: 4 }
        }, "\u6642\u9593\u5E2F"),
        React.createElement("div", {
          style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }
        },
          React.createElement("input", {
            type: "time",
            value: quickAdd.startTime || "",
            onChange: function(e){
              var v = e.target.value;
              setQuickAdd(function(p){
                return _objectSpread(_objectSpread({}, p), {}, { startTime: v, allDay: v ? false : p.allDay });
              });
            },
            style: { fontSize: 14, padding: "6px 8px", border: "1px solid #ccc", borderRadius: 5 }
          }),
          React.createElement("span", { style: { fontSize: 12, color: "#888" } }, "\u301C"),
          React.createElement("input", {
            type: "time",
            value: quickAdd.endTime || "",
            onChange: function(e){
              var v = e.target.value;
              setQuickAdd(function(p){
                return _objectSpread(_objectSpread({}, p), {}, { endTime: v, allDay: v ? false : p.allDay });
              });
            },
            style: { fontSize: 14, padding: "6px 8px", border: "1px solid #ccc", borderRadius: 5 }
          }),
          React.createElement("label", {
            style: { display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#666", cursor: "pointer", marginLeft: 6 }
          },
            React.createElement("input", {
              type: "checkbox",
              checked: !!quickAdd.allDay && !quickAdd.startTime && !quickAdd.endTime,
              onChange: function(e){
                var v = e.target.checked;
                setQuickAdd(function(p){
                  return _objectSpread(_objectSpread({}, p), {}, {
                    allDay: v,
                    startTime: v ? "" : p.startTime,
                    endTime: v ? "" : p.endTime
                  });
                });
              }
            }),
            React.createElement("span", null, "\u7D42\u65E5")
          )
        ),
        React.createElement("div", {
          style: { fontSize: 10, color: "#aaa", marginTop: 3 }
        }, "\u7A7A\u6B04\u306E\u307E\u307E\u4FDD\u5B58\u3059\u308B\u3068\u300C\u7D42\u65E5\u300D\u3068\u3057\u3066\u8A18\u9332\u3055\u308C\u307E\u3059")
      ),
      
      React.createElement("div", null,
        React.createElement("div", { style: { fontSize: 11, color: "#888", fontWeight: 600, marginBottom: 4 } }, "\u7D42\u4E86\u65E5 (\u8907\u6570\u65E5\u306E\u5834\u5408)"),
        React.createElement("input", {
          type: "date",
          value: quickAdd.endDate,
          onChange: function(e){ var v=e.target.value; setQuickAdd(function(p){ return _objectSpread(_objectSpread({}, p), {}, { endDate: v }); }); },
          style: {
            fontSize: 13, padding: "6px 8px",
            border: "1px solid #ccc", borderRadius: 5, boxSizing: "border-box"
          }
        })
      ),
      
      React.createElement("div", null,
        React.createElement("div", { style: { fontSize: 11, color: "#888", fontWeight: 600, marginBottom: 4 } }, "\u5185\u5BB9\u30E1\u30E2"),
        React.createElement(MemoEditableField, {
          key: "mef_qa_" + quickAdd.date,
          html: quickAdd.contentHtml || "",
          onChange: function(h){ setQuickAdd(function(p){ if (!p) return p; return _objectSpread(_objectSpread({}, p), {}, { contentHtml: h }); }); },
          placeholder: "詳細、URL、画像貼り付けなど",
          autoEdit: true,
          inlineButtons: false,
          guardOwner: "quickAdd_" + quickAdd.date
        })
      ),
      
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, paddingTop: 4 } },
        React.createElement("button", {
          onMouseDown: _fiFlushAll,
          onTouchStart: _fiFlushAll,
          onClick: function() {
            if (!quickAdd) return;
            
            _fiFlushAll();
            var titleNow = quickAdd.title;
            try {
              var inps = document.querySelectorAll("input[data-fi-key='quickAddTitle']");
              if (inps.length) titleNow = inps[inps.length - 1].value || "";
            } catch (_e) {}
            var html = (quickAdd.contentHtml || "").trim();
            var hasHtml = _hasText(html);
            var clean = {
              id: Date.now(),
              title: (titleNow || "").trim(),
              allDay: !(quickAdd.startTime || quickAdd.endTime),
              startTime: quickAdd.startTime || "",
              endTime: quickAdd.endTime || "",
              content: "",
              contentHtml: hasHtml ? html : "",
              endDate: (quickAdd.endDate || "").trim(),
              relatedStocks: [],
              categoryId: quickAdd.categoryId || ""
            };
            if (!clean.title && !hasHtml) {
              setQuickAdd(null); return;
            }
            var dt = quickAdd.date;
            save(function(prevData) {
              var prevDd = (prevData.trades && prevData.trades[dt]) || {};
              var prevEvents = Array.isArray(prevDd.events) ? prevDd.events : [];
              var newEvents = prevEvents.concat([clean]);
              return _objectSpread(_objectSpread({}, prevData), {}, {
                trades: _objectSpread(_objectSpread({}, prevData.trades), {}, _defineProperty({}, dt,
                  _objectSpread(_objectSpread({}, prevDd), {}, { events: newEvents })))
              });
            });
            setQuickAdd(null);
          },
          style: {
            marginLeft: "auto", padding: "8px 18px", fontSize: 13, fontWeight: 700,
            background: "#10B981", color: "#fff", border: "none",
            borderRadius: 6, cursor: "pointer"
          }
        }, "\u4FDD\u5B58")
      )
    )
  ));
  
  var catMgmtModal = catMgmtOpen && React.createElement(EventCategoryManagementModal, {
    eventCategories: eventCategories,
    save: save,
    onClose: function(){ setCatMgmtOpen(false); }
  });
  return React.createElement("div", null, grid, hoverPreview, bottomSheet, quickAddModal, catMgmtModal);
}


function EventCategoryManagementModal(_propECM) {
  var eventCategories = _propECM.eventCategories;
  var save = _propECM.save;
  var onClose = _propECM.onClose;
  useModalBack(true, onClose, "evcat-mgmt");
  var _usNew = useState({ name: "", color: "#6366F1" }),
      _usNewS = _slicedToArray(_usNew, 2),
      newCat = _usNewS[0], setNewCat = _usNewS[1];
  var updateCats = function(updater) {
    save(function(prevData) {
      var prevCustom = prevData.custom || {};
      var prevCats = (Array.isArray(prevCustom.eventCategories) ? prevCustom.eventCategories : []).slice();
      var newCats = updater(prevCats);
      return _objectSpread(_objectSpread({}, prevData), {}, {
        custom: _objectSpread(_objectSpread({}, prevCustom), {}, { eventCategories: newCats })
      });
    });
  };
  var addCat = function() {
    var nm = (newCat.name || "").trim();
    if (!nm) return;
    if (eventCategories.some(function(c){ return c.name === nm; })) {
      window._snAlert("\u540C\u540D\u306E\u30AB\u30C6\u30B4\u30EA\u304C\u3042\u308A\u307E\u3059");
      return;
    }
    var nid = "evcat_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
    updateCats(function(prev) { return prev.concat([{ id: nid, name: nm, color: newCat.color }]); });
    setNewCat({ name: "", color: newCat.color });
  };
  var renameCat = function(id, nm) {
    var t = (nm || "").trim();
    if (!t) return;
    updateCats(function(prev) { return prev.map(function(c){ return c.id === id ? _objectSpread(_objectSpread({}, c), {}, { name: t }) : c; }); });
  };
  var changeColor = function(id, color) {
    updateCats(function(prev) { return prev.map(function(c){ return c.id === id ? _objectSpread(_objectSpread({}, c), {}, { color: color }) : c; }); });
  };
  var delCat = function(id) {
    if (eventCategories.length <= 1) {
      window._snAlert("\u6700\u4F4E 1 \u3064\u306F\u30AB\u30C6\u30B4\u30EA\u3092\u6B8B\u3057\u3066\u304F\u3060\u3055\u3044");
      return;
    }
    window._snConfirm("\u3053\u306E\u30AB\u30C6\u30B4\u30EA\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F\n(\u3053\u306E\u30AB\u30C6\u30B4\u30EA\u306B\u5C5E\u3057\u3066\u3044\u305F\u4E88\u5B9A\u306F\u300C\u672A\u5206\u985E\u300D\u306B\u306A\u308A\u307E\u3059)").then(function(_ok){ if(!_ok) return;
    updateCats(function(prev) { return prev.filter(function(c){ return c.id !== id; }); });
    });
  };
  var moveCat = function(id, dir) {
    updateCats(function(prev) {
      var idx = prev.findIndex(function(c){ return c.id === id; });
      if (idx < 0) return prev;
      var ni = idx + dir;
      if (ni < 0 || ni >= prev.length) return prev;
      var arr = prev.slice();
      var t = arr[ni]; arr[ni] = arr[idx]; arr[idx] = t;
      return arr;
    });
  };
  return React.createElement("div", {
    onClick: onClose,
    style: {
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
      zIndex: 10001, display: "flex", alignItems: "center", justifyContent: "center",
      padding: 16
    }
  }, React.createElement("div", {
    onClick: function(e){ e.stopPropagation(); },
    style: {
      background: "#fff", borderRadius: 12,
      maxWidth: 520, width: "100%", maxHeight: "85vh",
      display: "flex", flexDirection: "column"
    }
  },
    React.createElement("div", {
      style: {
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px", borderBottom: "1px solid #e0ddd6", flexShrink: 0
      }
    },
      React.createElement("span", { style: { fontSize: 14, fontWeight: 700 } }, "\u2699 \u4E88\u5B9A\u30AB\u30C6\u30B4\u30EA\u7BA1\u7406"),
      React.createElement("button", {
        onClick: onClose,
        style: {
          padding: "6px 14px", fontSize: 13, fontWeight: 600,
          background: "#f5f4f0", color: "#555", border: "1px solid #ccc",
          borderRadius: 6, cursor: "pointer"
        }
      }, "\u9589\u3058\u308B")
    ),
    React.createElement("div", {
      style: { padding: "12px 16px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }
    },
      
      eventCategories.map(function(c, i) {
        return React.createElement("div", {
          key: c.id,
          style: {
            display: "flex", alignItems: "center", gap: 8,
            padding: "8px 10px", border: "1px solid #e0ddd6", borderRadius: 6
          }
        },
          React.createElement("input", {
            type: "color",
            value: c.color,
            onChange: function(e){ changeColor(c.id, e.target.value); },
            style: {
              width: 36, height: 30, padding: 0, border: "1px solid #ccc",
              borderRadius: 4, cursor: "pointer", flexShrink: 0, background: "#fff"
            }
          }),
          React.createElement("input", {
            type: "text",
            defaultValue: c.name,
            onBlur: function(e){ renameCat(c.id, e.target.value); },
            style: {
              flex: 1, fontSize: 13, padding: "5px 7px",
              border: "1px solid #ddd", borderRadius: 5
            }
          }),
          React.createElement("button", {
            onClick: function(){ moveCat(c.id, -1); },
            disabled: i === 0,
            style: {
              padding: "3px 8px", fontSize: 12, background: "#fff",
              border: "1px solid #ccc", borderRadius: 4,
              cursor: i === 0 ? "not-allowed" : "pointer", color: i === 0 ? "#ccc" : "#666"
            }
          }, "\u2191"),
          React.createElement("button", {
            onClick: function(){ moveCat(c.id, 1); },
            disabled: i === eventCategories.length - 1,
            style: {
              padding: "3px 8px", fontSize: 12, background: "#fff",
              border: "1px solid #ccc", borderRadius: 4,
              cursor: i === eventCategories.length - 1 ? "not-allowed" : "pointer",
              color: i === eventCategories.length - 1 ? "#ccc" : "#666"
            }
          }, "\u2193"),
          React.createElement("button", {
            onClick: function(){ delCat(c.id); },
            style: {
              padding: "3px 8px", fontSize: 12, background: "#fff",
              color: "#DC2626", border: "1px solid #FCA5A5",
              borderRadius: 4, cursor: "pointer"
            }
          }, "\u2715")
        );
      }),
      
      React.createElement("div", {
        style: {
          display: "flex", alignItems: "center", gap: 8, marginTop: 8,
          padding: "8px 10px", background: "#fafaf8",
          border: "1px dashed #ccc", borderRadius: 6
        }
      },
        React.createElement("input", {
          type: "color",
          value: newCat.color,
          onChange: function(e){ var v=e.target.value; setNewCat(function(p){ return _objectSpread(_objectSpread({}, p), {}, { color: v }); }); },
          style: {
            width: 36, height: 30, padding: 0, border: "1px solid #ccc",
            borderRadius: 4, cursor: "pointer", flexShrink: 0, background: "#fff"
          }
        }),
        React.createElement(FastInput, {
          type: "text",
          value: newCat.name,
          onChange: function(v){ setNewCat(function(p){ return _objectSpread(_objectSpread({}, p), {}, { name: v }); }); },
          onKeyDown: function(e){ if (e.key === "Enter") addCat(); },
          placeholder: "\u65B0\u3057\u3044\u30AB\u30C6\u30B4\u30EA\u540D",
          style: {
            flex: 1, fontSize: 13, padding: "5px 7px",
            border: "1px solid #ddd", borderRadius: 5
          }
        }),
        React.createElement("button", {
          onClick: addCat,
          style: {
            padding: "5px 14px", fontSize: 12, fontWeight: 700,
            background: "#10B981",
            color: "#fff", border: "none", borderRadius: 5,
            cursor: "pointer"
          }
        }, "\u8FFD\u52A0")
      )
    )
  ));
}






function _hdRecentRecords(data, days) {
  var all = _elCollectAllSignals(data);
  var now = new Date();
  var cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);
  var cutStr = cutoff.toISOString().slice(0, 10);
  return all.filter(function(r) { return r.date >= cutStr && _elInclData(r.signal); });   // ホームダッシュボード（勝ち/負けトップ・連敗）＝分析母数（データ算入）2026-07-22f
}


function _hdEnteredOnly(records) {
  return records.filter(function(r) { return _elIsEntered(r.signal, r.item); });
}


function _hdTagKey(s) {
  return s.isCustomTag ? "__c__" + (s.customTagText || "(空)") : (s.tag || "(未設定)");
}



function _hdGroupByTag(records, data) {
  var map = {};
  records.forEach(function(r) {
    _elTagEntries(r.signal).forEach(function(e) {
      if (!map[e.key]) map[e.key] = { key: e.key, label: e.label, records: [] };
      map[e.key].records.push(r);
    });
  });
  Object.keys(map).forEach(function(k) {
    map[k].stats = _elCalcStats(map[k].records, data);
  });
  return map;
}


function _hdWinTop3(records, data) {
  var g = _hdGroupByTag(records, data);
  return Object.values(g)
    .filter(function(x) { return x.stats.total >= 3 && x.stats.winPct != null && x.stats.winPct >= 50; })
    .sort(function(a, b) {
      if (b.stats.winPct !== a.stats.winPct) return b.stats.winPct - a.stats.winPct;
      return b.stats.total - a.stats.total;
    })
    .slice(0, 3);
}


function _hdLoseTop3(records, data) {
  var g = _hdGroupByTag(records, data);
  return Object.values(g)
    .filter(function(x) { return x.stats.total >= 3 && x.stats.winPct != null && x.stats.winPct < 50; })
    .sort(function(a, b) {
      if (a.stats.winPct !== b.stats.winPct) return a.stats.winPct - b.stats.winPct;
      return b.stats.total - a.stats.total;
    })
    .slice(0, 3);
}



function _hdConsecutiveLosses(records, minStreak, data) {
  if (minStreak == null) minStreak = 3;
  var g = _hdGroupByTag(records, data);
  var alerts = [];
  Object.values(g).forEach(function(grp) {
    
    var sorted = grp.records.slice().sort(function(a, b) {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return (b.signal.time || "").localeCompare(a.signal.time || "");
    });
    var streak = 0;
    for (var i = 0; i < sorted.length; i++) {
      // 勝敗はライブα基準（v2/v3はresult=null保存のためEP足から導出）
      var _aiCl = _elAlphaInfo(sorted[i], data);
      var _resCl = _elDynResult(sorted[i].signal, _aiCl.alpha, _aiCl.cutLine);
      if (_resCl === "ng") streak++;
      else if (_resCl === "ok") break;

    }
    if (streak >= minStreak) {
      alerts.push({
        key: grp.key,
        label: grp.label,
        streak: streak,
        total: grp.stats.total,
        lastDate: sorted[0] ? sorted[0].date : ""
      });
    }
  });
  return alerts.sort(function(a, b) { return b.streak - a.streak; });
}




function SignalDashboard(_ref_sd) {
  var data = _ref_sd.data,
    onOpenLog = _ref_sd.onOpenLog;

  
  var records = useMemo(function() {
    return _hdEnteredOnly(_hdRecentRecords(data, 30));
  }, [data]);

  var winTop = useMemo(function() { return _hdWinTop3(records, data); }, [records, data]);
  var loseTop = useMemo(function() { return _hdLoseTop3(records, data); }, [records, data]);
  var alerts = useMemo(function() { return _hdConsecutiveLosses(records, 3, data); }, [records, data]);

  
  if (records.length === 0) return null;

  var TagChip = function(grp, color) {
    return React.createElement("div", {
      key: grp.key,
      onClick: function() { onOpenLog && onOpenLog(); },
      style: {
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "6px 10px", borderRadius: 6, cursor: "pointer",
        background: color.bg, border: "1px solid " + color.br,
        fontSize: 12, fontWeight: 600
      },
      onMouseEnter: function(e) { e.currentTarget.style.transform = "translateY(-1px)"; },
      onMouseLeave: function(e) { e.currentTarget.style.transform = ""; }
    },
      React.createElement("span", {
        style: { color: color.tx, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
      }, grp.label),
      React.createElement("span", {
        style: { color: color.tx2, fontWeight: 700 }
      }, grp.stats.winPct + "%"),
      React.createElement("span", {
        style: { color: color.tx2, fontSize: 10, fontWeight: 500 }
      }, "(" + grp.stats.ok + "/" + grp.stats.total + ")")
    );
  };

  var winColor = { bg: "#FDECEA", br: "#FFCDD2", tx: "#7A1F1F", tx2: "#C0392B" };
  var loseColor = { bg: "#EAF3DE", br: "#A9DFBF", tx: "#1B5E20", tx2: "#2E7D32" };

  return React.createElement("div", { style: { marginBottom: 10 } },
    
    alerts.length > 0 && React.createElement("div", {
      style: {
        background: "#FFEBEE", border: "1.5px solid #EF5350", borderRadius: 8,
        padding: "8px 12px", marginBottom: 8, cursor: "pointer"
      },
      onClick: function() { onOpenLog && onOpenLog(); }
    },
      React.createElement("div", {
        style: { fontSize: 12, fontWeight: 700, color: "#B71C1C", marginBottom: 4 }
      }, "\u26A0\uFE0F \u9023\u6557\u30A2\u30E9\u30FC\u30C8 (\u76F4\u8FD130\u65E5)"),
      React.createElement("div", {
        style: { display: "flex", gap: 8, flexWrap: "wrap" }
      },
        alerts.map(function(a) {
          return React.createElement("div", {
            key: a.key,
            style: {
              background: "#fff", borderRadius: 5, padding: "4px 10px",
              fontSize: 12, fontWeight: 600, color: "#B71C1C",
              border: "1px solid #FFCDD2"
            }
          },
            React.createElement("span", { style: { maxWidth: 140, display: "inline-block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "middle" } }, a.label),
            React.createElement("span", { style: { marginLeft: 6, color: "#C62828", fontWeight: 700 } }, a.streak + "\u9023\u6557\u4E2D")
          );
        })
      )
    ),
    
    (winTop.length > 0 || loseTop.length > 0) && React.createElement("div", {
      style: {
        background: "#fff", border: "1px solid #e0ddd6", borderRadius: 8,
        padding: "8px 12px"
      }
    },
      React.createElement("div", {
        style: { fontSize: 10, color: "#999", fontWeight: 700, letterSpacing: 1, marginBottom: 6 }
      }, "\u76F4\u8FD130\u65E5 \u30B7\u30B0\u30CA\u30EB\u30B5\u30DE\u30EA\u30FC (\u5B9F\u30A8\u30F3\u30C8\u30EA\u30FC\u306E\u307F)"),
      winTop.length > 0 && React.createElement("div", { style: { marginBottom: loseTop.length > 0 ? 6 : 0 } },
        React.createElement("div", {
          style: { fontSize: 11, color: "#2E7D32", fontWeight: 700, marginBottom: 4 }
        }, "\uD83D\uDFE2 \u52DD\u3061\u30BF\u30B0 Top" + winTop.length),
        React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
          winTop.map(function(grp) { return TagChip(grp, winColor); })
        )
      ),
      loseTop.length > 0 && React.createElement("div", null,
        React.createElement("div", {
          style: { fontSize: 11, color: "#C0392B", fontWeight: 700, marginBottom: 4 }
        }, "\uD83D\uDD34 \u8CA0\u3051\u30BF\u30B0 Top" + loseTop.length),
        React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
          loseTop.map(function(grp) { return TagChip(grp, loseColor); })
        )
      )
    )
  );
}





var CA_URL = "https://silva-shin02.github.io/chart-annotator/";



var DEFAULT_STOCK_MAP = {
  "INPEX": { caTicker: "INPEX", code: "1605" },
  "JX金属": { caTicker: "JX金属", code: "5016" },
  "フジクラ": { caTicker: "フジクラ", code: "5803" },
  "川崎重工": { caTicker: "川崎重工業", code: "7012" },
  "IHI": { caTicker: "IHI", code: "7013" },
  "SBG": { caTicker: "ソフトバンク", code: "9984" },
  "日経平均株価": { caTicker: "", code: "" } 
};


function _caGetStockInfo(stock, custom) {
  var sc = (custom && custom.stockCodes) || {};
  if (sc[stock]) return sc[stock];
  if (DEFAULT_STOCK_MAP[stock]) return DEFAULT_STOCK_MAP[stock];
  return { caTicker: "", code: "" };
}




// 銘柄の表示ラベル 2026-11-11（ユーザー指示「銘柄名には番号も括弧で」）: 「フジクラ（5803）」。番号は stockCodes（設定の銘柄コード）→既定表（DEFAULT_STOCK_MAP）。
//   表示だけ＝保存する銘柄名・照合キーは変えない。custom は App 描画ごとに _caTagSetCustom で入る（_caTagCustom）。
function _stkCode(name) {
  if (!name || name === "日経平均株価") return "";
  var inf = _caGetStockInfo(name, (typeof _caTagCustom !== "undefined") ? _caTagCustom : null);
  return (inf && inf.code) ? String(inf.code) : "";
}
function _stkLbl(name) { var c = _stkCode(name); return c ? (name + "（" + c + "）") : (name || ""); }
function _caResolveDate(meta) {
  if (!meta) return "";
  
  var ad = String(meta.analysisDate || "").trim();
  if (ad) {
    var adNo = ad.replace(/-/g, "");
    if (/^\d{8}$/.test(adNo)) {
      return adNo.slice(0, 4) + "-" + adNo.slice(4, 6) + "-" + adNo.slice(6, 8);
    }
    return ad;
  }
  
  
  var candidates = [meta.id, meta.name, meta.ticker];
  if (meta._raw) {
    for (var k in meta._raw) {
      if (typeof meta._raw[k] === "string") candidates.push(meta._raw[k]);
    }
  }
  for (var i = 0; i < candidates.length; i++) {
    var s = String(candidates[i] || "");
    if (!s) continue;
    
    var m1 = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m1) return m1[1] + "-" + m1[2] + "-" + m1[3];
    
    var m2 = s.match(/(20\d{2})(\d{2})(\d{2})/);
    if (m2) return m2[1] + "-" + m2[2] + "-" + m2[3];
  }
  
  
  if (meta.savedAt) {
    var dt = new Date(meta.savedAt);
    if (!isNaN(dt.getTime())) {
      var jst = new Date(dt.getTime() + 9 * 3600 * 1000);
      var y = jst.getUTCFullYear();
      var mo = jst.getUTCMonth() + 1;
      var da = jst.getUTCDate();
      if (y >= 2000 && y < 2100) {
        return y + "-" + (mo < 10 ? "0" + mo : mo) + "-" + (da < 10 ? "0" + da : da);
      }
    }
  }
  return "";
}





function _caBuildUrl(code, date, draftId) {
  if (!code || !date) return CA_URL;
  
  var url = CA_URL + "?" + encodeURIComponent(code) + "_" + encodeURIComponent(date);
  if (draftId) url += "&id=" + encodeURIComponent(draftId);
  return url;
}



function _caOpen(code, date, draftId) {
  // CAは別タブ/別画面へ遷移する。iOSは背面タブをメモリ不足で破棄しがちで、書きかけの保存が間に合わず
  // 記録が消える事故があった。開く直前に保存を強制（localStorageは同期書き込み・Firebaseは即時push）。2026-06-16
  try { if (typeof _stFlush === "function") _stFlush(false); } catch(e){}
  try { if (typeof window._snFbFlushNow === "function") window._snFbFlushNow(); } catch(e){}
  var url = _caBuildUrl(code, date, draftId);
  try { console.log("[CA] open url:", url); } catch(_){}
  try {
    var a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch(e) {
    try { window.location.href = url; } catch(e2) {
      console.warn("[chart_annotator] open failed:", e2);
    }
  }
}





var _caMetaCache = { data: null, at: 0, err: null };
var _caMetaInFlight = null; 
// CA下書き一覧（/chart-annotator-drafts を丸ごと）の取得。2026-10-17: 一度読めたらアプリを閉じるまで使い回し、forceRefresh（各欄の↻）でだけ取り直す。
//   旧＝30秒キャッシュで、日別ページのCAチャート欄・日足・銘柄履歴などを開くたびに一覧を丸ごと再取得していた（Realtime Database ダウンロードの無料枠超過の一因）。
function _caFetchMeta(cfg, forceRefresh) {
  var now = Date.now();
  if (!forceRefresh && _caMetaCache.data) {
    return Promise.resolve(_caMetaCache.data);
  }
  
  if (!forceRefresh && _caMetaInFlight) {
    return _caMetaInFlight;
  }
  if (!cfg || !cfg.fbUrl) {
    return Promise.reject(new Error("Firebase URL未設定"));
  }
  var base = cfg.fbUrl.replace(/\/$/, "") + "/chart-annotator-drafts";
  var auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
  var p = fetch(base + ".json" + auth)
    .then(function(r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return _fbJsonTracked(r, "CA下書き一覧");
    })
    .then(function(j) {
      if (!j || typeof j !== "object") {
        _caMetaCache = { data: [], at: now, err: null };
        return [];
      }
      var arr = Object.keys(j).map(function(id) {
        var m = j[id] || {};
        return {
          id: id,
          ticker: m.ticker || "",
          name: m.name || "",
          savedAt: m.savedAt || 0,
          thumbUrl: m.thumbUrl || "",
          analysisDate: m.analysisDate || "",
          _raw: m
        };
      });
      try {
        console.log("[CA] fetched meta count=" + arr.length);
      } catch(e){}
      _caMetaCache = { data: arr, at: now, err: null };
      return arr;
    })
    .catch(function(e) {
      _caMetaCache = { data: null, at: now, err: e };
      throw e;
    });
  _caMetaInFlight = p;
  
  p.then(function() { _caMetaInFlight = null; }, function() { _caMetaInFlight = null; });
  return p;
}





function _caFilterByStockDate(metaList, caTicker, date, code) {
  if (!metaList || !date) return [];
  var dateNorm = String(date).replace(/-/g, "");
  var codeStr = code ? String(code) : "";
  var srcCodeNum = codeStr || _caExtractCode(caTicker);
  var _tickerMatch = function(m) {
    if (caTicker && m.ticker === caTicker) return true;
    if (caTicker && m.name && String(m.name).indexOf(caTicker) >= 0) return true;
    if (codeStr && m.name && String(m.name).indexOf(codeStr) >= 0) return true;
    if (codeStr && m.ticker && String(m.ticker).indexOf(codeStr) >= 0) return true;
    
    if (srcCodeNum) {
      var mCode = _caExtractCode(m.ticker) || _caExtractCode(m.name) || _caExtractCode(m.id);
      if (mCode && mCode === srcCodeNum) return true;
    }
    return false;
  };
  var _dateMatch = function(m) {
    var adNorm = String(m.analysisDate || "").replace(/-/g, "");
    if (adNorm === dateNorm) return true;
    
    if (m.name) {
      var nmNorm = String(m.name).replace(/-/g, "");
      if (codeStr && nmNorm.indexOf(codeStr + "_" + dateNorm) >= 0) return true;
      if (nmNorm.indexOf(dateNorm) >= 0) return true;
    }
    return false;
  };
  var matched = metaList.filter(function(m) {
    return _tickerMatch(m) && _dateMatch(m);
  });
  return matched.sort(function(a, b) { return (b.savedAt || 0) - (a.savedAt || 0); });
}





// ===== CA タグ → SN 表示（2026-10-14・ユーザー指示「CAでつけたタグを SN に自動で反映」）=====
// タグは CA（Chart Annotator）で付け、SN は読むだけ（SN からは付け外ししない）。SN 自身の旧タグ(chartShapeTags/stockTags)は
//   CA のタグと並べて表示し、チャート詳細の「SN の旧タグ」で×で消せる。新しく SN でタグを付ける UI は廃止。
// 読み込み元：Firebase（chart-annotator-drafts=メタ / ca-chart-tags=チャートID→{tagIds} / ca-tag-defs={defs} / ca-tag-cats={cats}）。
//   足りない分は同じオリジンの CA の localStorage（ca_meta_v1 / ca_chart_tag_map_v1 / ca_chart_tag_defs_v1 / ca_chart_tag_cats_v1）で補う。
// 照合：CA チャートの ticker/日付 → SN の「銘柄_日付」（_caFilterByStockDate と同じ規則・銘柄は custom.stockCodes + DEFAULT_STOCK_MAP）。
// 文字列表現："カテゴリ名:タグ名"（カテゴリ無し=タグ名のみ）。
//   「取引」扱い＝CA のカテゴリ名が「取引」／SN の取引カテゴリ(custom.chartShapeCats["取引"])にある名前／ノーシグナル・有効シグナルなし
//   → "取引:タグ名" にして、DNF/Z（_elTradeTagMarker）と本日の取引銘柄バーの判定に効かせる。
// 再描画：読み込みで中身が変わったら window "sn_ca_tags_loaded" を飛ばし、_caTagVer を進める（App が受けて再描画）。
var _caTagRaw = null, _caTagRawAt = 0, _caTagLoading = null, _caTagSig = "", _caTagVer = 0;
var _caTagCustom = null;
var _caTagIdxCache = { raw: null, custom: null, idx: null };
var _CA_TAG_TRADE_CAT = "取引";   // 取引
// ===== CA の銘柄を SN の銘柄一覧へ自動追加 2026-11-11（ユーザー指示「CAに追加した銘柄は自動でSNに」「既にある分も」）=====
// CA の銘柄一覧＝Firebase /chart-annotator-tickers（名前の配列）＋コード＝/chart-annotator-prefs/ca_ticker_codes_v1（{v: JSON文字列}）。
//   Firebase が無い/読めないときは同じオリジンの CA の localStorage（ca_tickers_v1 / ca_ticker_codes_v1）。
// 照合は SN の各銘柄の CA 対応（_caGetStockInfo の caTicker・code）と銘柄名。どれにも当たらない CA 銘柄だけ末尾に足し、stockCodes に caTicker/code を入れる。
// SN で削除した銘柄は custom.caAutoSkip に入る（app-04 handleDelStock）＝自動で戻さない（復元で外れる）。
function _caStocksLoad(cfg) {
  var loc = function() {
    var t = null, c = null;
    try { t = JSON.parse(localStorage.getItem("ca_tickers_v1") || "null"); } catch (_) {}
    try { c = JSON.parse(localStorage.getItem("ca_ticker_codes_v1") || "null"); } catch (_) {}
    return { tickers: Array.isArray(t) ? t : [], codes: (c && typeof c === "object") ? c : {} };
  };
  if (!cfg || !cfg.fbUrl) return Promise.resolve(loc());
  var base = cfg.fbUrl.replace(/\/$/, ""), auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
  var get = function(p) { return fetch(base + p + ".json" + auth).then(function(r) { return r.ok ? _fbJsonTracked(r, "CA銘柄") : null; }).catch(function() { return null; }); };
  return Promise.all([get("/chart-annotator-tickers"), get("/chart-annotator-prefs/ca_ticker_codes_v1")]).then(function(r) {
    var l = loc();
    var t = Array.isArray(r[0]) && r[0].length ? r[0] : l.tickers;
    var c = {};
    try { if (r[1] && r[1].v) c = JSON.parse(r[1].v) || {}; } catch (_) {}
    return { tickers: t, codes: Object.assign({}, l.codes, c) };
  });
}
function _caStocksMerge(prev, ca) {
  var pc = prev.custom || {};
  var ps = (pc.stocks && pc.stocks.length > 0) ? pc.stocks.slice() : [].concat(DEF_STOCKS);
  var skip = Array.isArray(pc.caAutoSkip) ? pc.caAutoSkip : [];
  var names = {}, codes = {};
  ps.forEach(function(s) { names[s] = 1; var inf = _caGetStockInfo(s, pc); if (inf && inf.caTicker) names[inf.caTicker] = 1; if (inf && inf.code) codes[String(inf.code)] = 1; });
  var psc = Object.assign({}, pc.stockCodes || {}), added = [];
  (ca.tickers || []).forEach(function(t) {
    if (!t || typeof t !== "string") return;
    var _dm = DEFAULT_STOCK_MAP[t];
    var cd = ca.codes && ca.codes[t] ? String(ca.codes[t]) : ((_dm && _dm.code) || "");
    if (names[t] || (cd && codes[cd]) || skip.indexOf(t) >= 0) return;
    ps.push(t); names[t] = 1; if (cd) codes[cd] = 1;
    if (!psc[t]) psc[t] = { caTicker: (_dm && _dm.caTicker) || t, code: cd };
    added.push(t);
  });
  if (!added.length) return prev;
  try { console.log("[CA銘柄] SNに追加:", added.join(", ")); } catch (_) {}
  return Object.assign({}, prev, { custom: Object.assign({}, pc, { stocks: ps, stockCodes: psc }) });
}
function _caStocksSync(cfg, save) {
  return _caStocksLoad(cfg).then(function(ca) { if (ca && ca.tickers && ca.tickers.length) save(function(prev) { return _caStocksMerge(prev, ca); }); }).catch(function(e) { try { console.warn("[CA銘柄] failed:", e); } catch (_) {} });
}
function _caTagSetCustom(custom) { _caTagCustom = custom || null; }
function _caTagLocalRaw() {
  try {
    var metas = JSON.parse(localStorage.getItem("ca_meta_v1") || "[]");
    var map = JSON.parse(localStorage.getItem("ca_chart_tag_map_v1") || "{}");
    var defs = JSON.parse(localStorage.getItem("ca_chart_tag_defs_v1") || "[]");
    var cats = JSON.parse(localStorage.getItem("ca_chart_tag_cats_v1") || "[]");
    if (!Array.isArray(metas) || !map || typeof map !== "object") return null;
    return { metas: metas, map: map, defs: Array.isArray(defs) ? defs : [], cats: Array.isArray(cats) ? cats : [] };
  } catch (e) { return null; }
}
function _caTagFetchFb(cfg, force) {
  var base = cfg.fbUrl.replace(/\/$/, ""), auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
  var get = function(p) {
    return fetch(base + p + ".json" + auth).then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return _fbJsonTracked(r, "CAタグ"); });
  };
  return Promise.all([_caFetchMeta(cfg, !!force), get("/ca-chart-tags"), get("/ca-tag-defs"), get("/ca-tag-cats")]).then(function(r) {
    var map = {}, t = r[1] || {};
    Object.keys(t).forEach(function(id) { var v = t[id]; if (v && Array.isArray(v.tagIds) && v.tagIds.length) map[id] = v.tagIds; });
    return { metas: (r[0] || []).slice(), map: map,
      defs: (r[2] && Array.isArray(r[2].defs)) ? r[2].defs : [],
      cats: (r[3] && Array.isArray(r[3].cats)) ? r[3].cats : [] };
  });
}
// 読み込み。一度読めたら force=true（起動時・タグ欄の↻）まで取り直さない。
// 2026-10-17 Firebase の Realtime Database ダウンロードが無料枠を超えた日が出た原因: 旧＝30秒キャッシュで、画面に戻るたび（focus/visibilitychange）
//   ＋チャート詳細を開くたびに /chart-annotator-drafts（CA下書きの一覧）ほか4か所を丸ごと再取得していた。→ 起動時＋↻だけに。
function _caTagsRefresh(cfg, force) {
  if (!force && _caTagRaw) return Promise.resolve(_caTagRaw);
  if (_caTagLoading) return _caTagLoading;
  var fbP = (cfg && cfg.fbUrl)
    ? _caTagFetchFb(cfg, force).catch(function(e) { try { console.warn("[CA tags] firebase failed:", e); } catch (_) {} return null; })
    : Promise.resolve(null);
  _caTagLoading = fbP.then(function(fb) {
    var loc = _caTagLocalRaw(), raw = fb;
    if (!raw) raw = loc;
    else if (loc) {
      if (!raw.defs.length) raw.defs = loc.defs;
      if (!raw.cats.length) raw.cats = loc.cats;
      if (!Object.keys(raw.map).length) raw.map = loc.map;
      var ids = {};
      raw.metas.forEach(function(m) { if (m) ids[m.id] = 1; });
      loc.metas.forEach(function(m) { if (m && m.id && !ids[m.id]) raw.metas.push(m); });
    }
    _caTagLoading = null;
    _caTagRawAt = Date.now();
    if (raw) {
      var sig = "";
      try { sig = JSON.stringify([raw.map, raw.defs, raw.cats, raw.metas.length]); } catch (e) {}
      _caTagRaw = raw;
      if (sig !== _caTagSig) {
        _caTagSig = sig; _caTagVer++;
        try { window.dispatchEvent(new Event("sn_ca_tags_loaded")); } catch (e) {}
      }
    }
    return _caTagRaw;
  }, function() { _caTagLoading = null; return _caTagRaw; });
  return _caTagLoading;
}
function _caTagIdx() {
  var raw = _caTagRaw, custom = _caTagCustom, c = _caTagIdxCache;
  if (!raw) return null;
  if (c.raw === raw && c.custom === custom && c.idx) return c.idx;
  var catName = {};
  raw.cats.forEach(function(x) { if (x && x.id) catName[x.id] = x.name || ""; });
  var defById = {}, defOrder = {};
  raw.defs.forEach(function(d, i) { if (d && d.id) { defById[d.id] = d; defOrder[d.id] = i; } });
  var tradeNames = {};
  ((custom && custom.chartShapeCats && custom.chartShapeCats[_CA_TAG_TRADE_CAT]) || []).forEach(function(n) { tradeNames[n] = 1; });
  _NOSIG_TAG_NAMES.forEach(function(n) { tradeNames[n] = 1; });
  var stocks = {};
  Object.keys((custom && custom.stockCodes) || {}).forEach(function(s) { stocks[s] = 1; });
  Object.keys(DEFAULT_STOCK_MAP).forEach(function(s) { stocks[s] = 1; });
  var stockList = Object.keys(stocks).map(function(s) { return { stock: s, info: _caGetStockInfo(s, custom) }; })
    .filter(function(x) { return x.info && (x.info.caTicker || x.info.code); });
  var byKey = {}, byDate = {}, byStock = {}, all = {};
  raw.metas.forEach(function(m) {
    var ids = m && raw.map[m.id];
    if (!ids || !ids.length) return;
    var date = _caResolveDate(m);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    var tags = [];
    ids.forEach(function(id) {
      var d = defById[id];
      if (!d || !d.name) return;
      var cn = (d.catId && catName[d.catId]) || "";
      var trade = cn === _CA_TAG_TRADE_CAT || !!tradeNames[d.name];
      tags.push({ id: id, name: d.name, color: d.color || "#6366F1", trade: trade,
        s: trade ? _CA_TAG_TRADE_CAT + ":" + d.name : (cn ? cn + ":" + d.name : d.name) });
    });
    if (!tags.length) return;
    stockList.forEach(function(x) {
      if (!_caFilterByStockDate([m], x.info.caTicker, date, x.info.code).length) return;
      var arr = byKey[x.stock + "_" + date] || (byKey[x.stock + "_" + date] = []);
      tags.forEach(function(t) { if (!arr.some(function(a) { return a.id === t.id; })) arr.push(t); });
      var bd = byDate[date] || (byDate[date] = {}), bs = byStock[x.stock] || (byStock[x.stock] = {});
      tags.forEach(function(t) { bd[t.s] = 1; bs[t.s] = t; all[t.s] = 1; });
    });
  });
  Object.keys(byKey).forEach(function(k) {
    byKey[k].sort(function(a, b) { return (defOrder[a.id] || 0) - (defOrder[b.id] || 0); });
  });
  var idx = { byKey: byKey, byDate: byDate, byStock: byStock, all: all };
  _caTagIdxCache = { raw: raw, custom: custom, idx: idx };
  return idx;
}
// 銘柄_日付 の CA タグ [{id,name,color,trade,s}]
function _caTagsOf(stock, date) { var idx = _caTagIdx(); return (idx && idx.byKey[stock + "_" + date]) || []; }
// 銘柄_日付 の CA タグ文字列 ["カテゴリ:名前", ...]
function _caTagStrs(stock, date) { return _caTagsOf(stock, date).map(function(t) { return t.s; }); }
// その日（全銘柄）の CA タグ文字列
function _caTagStrsOnDate(date) { var idx = _caTagIdx(); return idx && idx.byDate[date] ? Object.keys(idx.byDate[date]) : []; }
// CA タグの付いている日付
function _caTagDates() { var idx = _caTagIdx(); return idx ? Object.keys(idx.byDate) : []; }
// 全 CA タグ文字列
function _caTagAllStrs() { var idx = _caTagIdx(); return idx ? Object.keys(idx.all) : []; }
// その銘柄に付いたことのある CA タグ [{s,name,color,...}]（振り返りの絞り込み候補）
function _caTagsOfStock(stock) {
  var idx = _caTagIdx(), m = idx && idx.byStock[stock];
  return m ? Object.keys(m).map(function(k) { return m[k]; }) : [];
}
// CA タグのチップ（CA と同じ「タグ色の地に白字」）
function _caTagChip(t, key, opt) {
  opt = opt || {};
  return React.createElement("span", { key: key, title: "CA で付けたタグ" + (t.trade ? "（取引）" : ""),
    onClick: opt.onClick,
    style: { display: "inline-block", padding: opt.sm ? "1px 6px" : "2px 7px", borderRadius: 5, fontSize: 10, fontWeight: 700,
      background: t.color, color: "#fff", margin: opt.margin || 0, whiteSpace: "nowrap",
      cursor: opt.onClick ? "pointer" : "default",
      outline: opt.on ? "2px solid #4338CA" : "none", opacity: (opt.on === false) ? 0.55 : 1 } }, t.name);
}
// チャート詳細のタグ欄（旧 TagPicker の置き換え）。CA のタグ（読み取り専用）＋ SN の旧タグ（×で削除）。
//   ChartSection は React.memo なので、自分で "sn_ca_tags_loaded" を受けて再描画する。
function SnCaTagSection(props) {
  var _u = useState(_caTagVer), setV = _u[1];
  useEffect(function() {
    var on = function() { setV(_caTagVer); };
    window.addEventListener("sn_ca_tags_loaded", on);
    _caTagsRefresh(props.cfg, false);
    return function() { window.removeEventListener("sn_ca_tags_loaded", on); };
  }, []);
  var caTags = _caTagsOf(props.stock, props.date);
  var oldTags = props.oldTags || [];
  var head = { fontSize: 13, color: "#888", fontWeight: 600, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 };
  return React.createElement("div", { style: { marginTop: 8 } },
    React.createElement("div", { style: head }, "🏷️ タグ（CA で付けたもの）",
      React.createElement("button", { title: "CA のタグを読み直す",
        onClick: function() { _caTagsRefresh(props.cfg, true); },
        style: { border: "1px solid #ddd", background: "#fff", color: "#888", borderRadius: 5, fontSize: 11, padding: "0 6px", cursor: "pointer" } }, "↻")),
    caTags.length
      ? React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } },
          caTags.map(function(t) { return _caTagChip(t, t.id); }))
      : React.createElement("div", { style: { fontSize: 11, color: "#aaa" } }, "なし（タグは CA のエディタで付けます）"),
    oldTags.length > 0 && React.createElement("div", { style: { marginTop: 8 } },
      React.createElement("div", { style: { fontSize: 11, color: "#999", fontWeight: 600, marginBottom: 4 } }, "SN の旧タグ（× で削除）"),
      React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } },
        oldTags.map(function(t) {
          return React.createElement("span", { key: t,
            style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 4px 2px 7px", borderRadius: 4, fontSize: 10, fontWeight: 600,
              background: "#EEF4FF", color: "#1a1a1a", border: "1px solid #7A9CC8" } },
            stripCat(t),
            React.createElement("button", { title: "この旧タグを削除",
              onClick: function() { if (props.onRemoveOld) props.onRemoveOld(t); },
              style: { border: "none", background: "transparent", color: "#888", fontSize: 12, lineHeight: 1, padding: "0 2px", cursor: "pointer" } }, "×"));
        })))
  );
}


var _caDraftInFlight = {};





function _caFetchDraftData(cfg, draftId, forceRefresh) {
  if (!cfg || !cfg.fbUrl || !draftId) return Promise.resolve(null);
  if (!forceRefresh && _caDraftInFlight[draftId]) return _caDraftInFlight[draftId];

  var idbKey = "cadraft_" + draftId;
  
  var curSavedAt = 0;
  if (_caMetaCache && _caMetaCache.data) {
    for (var i = 0; i < _caMetaCache.data.length; i++) {
      if (_caMetaCache.data[i].id === draftId) {
        curSavedAt = _caMetaCache.data[i].savedAt || 0;
        break;
      }
    }
  }

  var base = cfg.fbUrl.replace(/\/$/, "") + "/chart-annotator-drafts-data";
  var auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
  var doFetch = function() {
    return fetch(base + "/" + encodeURIComponent(draftId) + ".json" + auth)
      .then(function(r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return _fbJsonTracked(r, "CA下書きデータ");
      })
      .then(function(data) {
        if (!data) return null;
        
        try { snIdbSet(idbKey, { data: data, savedAt: curSavedAt, at: Date.now() }); } catch(_){}
        return data;
      })
      .catch(function(e) {
        console.warn("[CA] fetch draft-data failed:", e);
        return null;
      });
  };

  var p;
  if (forceRefresh) {
    p = doFetch();
  } else {
    p = snIdbGet(idbKey).then(function(cached) {
      if (cached && cached.data) {
        
        
        if (!curSavedAt || curSavedAt <= (cached.savedAt || 0)) {
          return cached.data;
        }
      }
      return doFetch();
    }).catch(function() { return doFetch(); });
  }

  _caDraftInFlight[draftId] = p;
  
  p.then(function() { delete _caDraftInFlight[draftId]; }, function() { delete _caDraftInFlight[draftId]; });
  return p;
}


function _caExtractCode(s) {
  var m = String(s || "").match(/(\d{4,5})/);
  return m ? m[1] : "";
}


var _CA_BAR_CACHE_PREFIX = "sn_dcc_ca_bar_v1_";
function _caBarCacheGet(draftId) {
  if (!draftId) return null;
  try {
    var v = localStorage.getItem(_CA_BAR_CACHE_PREFIX + draftId);
    if (!v) return null;
    return JSON.parse(v);
  } catch(e) { return null; }
}
function _caBarCacheSet(draftId, bar) {
  if (!draftId || !bar) return;
  try {
    localStorage.setItem(_CA_BAR_CACHE_PREFIX + draftId, JSON.stringify(bar));
  } catch(e) {}
}


function _caFindPrevDraftMeta(metaList, caTicker, curDate, code) {
  if (!metaList || !metaList.length || !curDate) return null;
  var curDateNum = curDate.replace(/-/g, "");
  if (!curDateNum) return null;
  var codeStr = code ? String(code) : "";
  
  var srcCodeNum = codeStr || _caExtractCode(caTicker);
  
  var rejectStats = { tickerMismatch: 0, noDate: 0, futureDate: 0, sameDate: 0 };
  var candidates = metaList.filter(function(m) {
    
    var match = false;
    if (caTicker && m.ticker === caTicker) match = true;
    if (!match && caTicker && m.name && String(m.name).indexOf(caTicker) >= 0) match = true;
    if (!match && codeStr && m.name && String(m.name).indexOf(codeStr) >= 0) match = true;
    if (!match && codeStr && m.ticker && String(m.ticker).indexOf(codeStr) >= 0) match = true;
    
    if (!match && srcCodeNum) {
      var mCode = _caExtractCode(m.ticker) || _caExtractCode(m.name) || _caExtractCode(m.id);
      if (mCode && mCode === srcCodeNum) match = true;
    }
    if (!match) { rejectStats.tickerMismatch++; return false; }
    
    var adStr = _caResolveDate(m);
    var ad = String(adStr || "").replace(/-/g, "");
    if (!ad) { rejectStats.noDate++; return false; }
    if (ad === curDateNum) { rejectStats.sameDate++; return false; }
    if (ad > curDateNum) { rejectStats.futureDate++; return false; }
    return true;
  });
  if (!candidates.length) {
    try {
      console.log("[caFindPrev] cur=" + curDate + " ticker=" + caTicker + "/" + codeStr
        + " srcCodeNum=" + srcCodeNum + " NO_CANDIDATES"
        + " (totalMeta=" + metaList.length
        + " rejected: tickerMismatch=" + rejectStats.tickerMismatch
        + " noDate=" + rejectStats.noDate
        + " sameDate=" + rejectStats.sameDate
        + " futureDate=" + rejectStats.futureDate + ")");
    } catch(_){}
    return null;
  }
  
  candidates.sort(function(a, b) {
    var aa = String(_caResolveDate(a) || "").replace(/-/g, "");
    var bb = String(_caResolveDate(b) || "").replace(/-/g, "");
    if (aa !== bb) return bb.localeCompare(aa);
    return (b.savedAt || 0) - (a.savedAt || 0);
  });
  try {
    console.log("[caFindPrev] cur=" + curDate + " ticker=" + caTicker + "/" + codeStr
      + " candidates=" + candidates.length
      + " top3=" + candidates.slice(0,3).map(function(m){ return _caResolveDate(m) + "(" + (m.id||"").slice(0,8) + ")"; }).join(","));
  } catch(_){}
  return candidates[0];
}



function _businessDaysBetween(a, b) {
  if (!a || !b) return Infinity;
  var da = new Date(a + "T00:00:00");
  var db = new Date(b + "T00:00:00");
  if (isNaN(da.getTime()) || isNaN(db.getTime())) return Infinity;
  var forward = da < db;
  if (!forward) { var t = da; da = db; db = t; }
  var count = 0;
  var cur = new Date(da);
  while (cur < db) {
    cur.setDate(cur.getDate() + 1);
    var dow = cur.getDay(); 
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
}








var _MACRO_LOCAL_RANGES = [
  { tag: "激強",   min: 5 },
  { tag: "強",     min: 3,  max: 5 },
  { tag: "やや強", min: 1,  max: 3 },
  { tag: "普通",   min: -1, max: 1 },
  { tag: "やや弱", min: -3, max: -1 },
  { tag: "弱",     min: -5, max: -3 },
  { tag: "激弱",                max: -5 }
];
function _macroLocalFromPct(pct) {
  if (pct == null || isNaN(pct)) return "";
  for (var i = 0; i < _MACRO_LOCAL_RANGES.length; i++) {
    var r = _MACRO_LOCAL_RANGES[i];
    var inMin = (r.min == null) || (pct >= r.min);
    var inMax = (r.max == null) || (pct < r.max);
    if (inMin && inMax) return r.tag;
  }
  return "";
}

function _macroLastClose(bars) {
  if (!bars || !bars.length) return null;
  for (var i = bars.length - 1; i >= 0; i--) {
    var b = bars[i];
    if (b == null) continue;
    var v = null;
    if (typeof b.c === "number") v = b.c;
    else if (typeof b.close === "number") v = b.close;
    else if (typeof b[4] === "number") v = b[4]; 
    if (v != null && !isNaN(v) && v > 0) return v;
  }
  return null;
}



function _macroLocalDetectFromCa(cfg, stock, date, custom) {
  if (!cfg || !cfg.fbUrl || !stock || !date) return Promise.resolve({ reason: "config" });
  var info = _caGetStockInfo(stock, custom);
  if (!info.caTicker && !info.code) return Promise.resolve({ reason: "no-ticker" });
  return _caFetchMeta(cfg, false).then(function(allMeta) {
    var todayList = _caFilterByStockDate(allMeta, info.caTicker, date, info.code);
    if (!todayList.length) return { reason: "no-today" };
    var curMeta = todayList[0];
    var prevMeta = _caFindPrevDraftMeta(allMeta, info.caTicker, date, info.code);
    if (!prevMeta) return { reason: "no-prev" };
    var curDate = _caResolveDate(curMeta) || date;
    var prevDate = _caResolveDate(prevMeta) || "";
    
    var bd = _businessDaysBetween(prevDate, curDate);
    if (bd > 7) {
      try { console.warn("[macroLocal] prev draft is " + bd + " business days old (prevDate=" + prevDate + " curDate=" + curDate + "). Skipping auto-detect."); } catch(_){}
      return { reason: "prev-too-old", curDate: curDate, prevDate: prevDate, businessDays: bd };
    }
    try {
      console.log("[macroLocal] stock=" + stock + " ticker=" + info.caTicker + "/" + info.code
        + " curDate=" + curDate + " prevDate=" + prevDate + " bdDiff=" + bd
        + " curId=" + curMeta.id + " prevId=" + prevMeta.id);
    } catch(_){}
    return Promise.all([
      _caFetchDraftData(cfg, curMeta.id),
      _caFetchDraftData(cfg, prevMeta.id)
    ]).then(function(results) {
      var curD = results[0] && results[0].analysisData;
      var prevD = results[1] && results[1].analysisData;
      var curBars = curD && curD.bars_1m;
      var prevBars = prevD && prevD.bars_1m;
      var curClose = _macroLastClose(curBars);
      var prevClose = _macroLastClose(prevBars);
      try {
        console.log("[macroLocal] curBars=" + (curBars ? curBars.length : 0)
          + " prevBars=" + (prevBars ? prevBars.length : 0)
          + " curClose=" + curClose + " prevClose=" + prevClose);
      } catch(_){}
      if (curClose == null) return { reason: "no-cur-bars", curDate: curDate, prevDate: prevDate };
      if (prevClose == null || prevClose === 0) return { reason: "no-prev-bars", curDate: curDate, prevDate: prevDate };
      var pct = (curClose - prevClose) / prevClose * 100;
      var tag = _macroLocalFromPct(pct);
      try {
        console.log("[macroLocal] RESULT pct=" + pct.toFixed(3) + "% tag=" + tag);
      } catch(_){}
      return { tag: tag, pct: pct, curClose: curClose, prevClose: prevClose, curDate: curDate, prevDate: prevDate };
    });
  }).catch(function(e) {
    console.warn("[macroLocal] detect failed:", e);
    return { reason: "fetch-error" };
  });
}










function _simResample(bars, n) {
  if (!bars || !bars.length || n <= 0) return null;
  var m = bars.length;
  var prices = new Array(n);
  var ema9Above = new Array(n);
  var vwapAbove = new Array(n);
  var mn = Infinity, mx = -Infinity;
  
  for (var i = 0; i < m; i++) {
    if (bars[i].l < mn) mn = bars[i].l;
    if (bars[i].h > mx) mx = bars[i].h;
  }
  var range = mx - mn;
  if (range <= 0) return null;
  
  for (var j = 0; j < n; j++) {
    var idx = Math.min(m - 1, Math.round((j / (n - 1)) * (m - 1)));
    var b = bars[idx] || bars[m - 1];
    prices[j] = (b.c - mn) / range;
    ema9Above[j] = (b.ema9 != null && b.c >= b.ema9) ? 1 : 0;
    vwapAbove[j] = (b.vwap != null && b.c >= b.vwap) ? 1 : 0;
  }
  return { prices: prices, ema9Above: ema9Above, vwapAbove: vwapAbove };
}




function _simComputeFeatures(analysisData, refData) {
  if (!analysisData || !analysisData.bars_1m || analysisData.bars_1m.length < 10) return null;
  var bars = analysisData.bars_1m;
  var open = bars[0].o;
  var close = bars[bars.length - 1].c;
  var high = -Infinity, low = Infinity;
  for (var i = 0; i < bars.length; i++) {
    if (bars[i].h > high) high = bars[i].h;
    if (bars[i].l < low) low = bars[i].l;
  }
  var rangePct = open > 0 ? ((high - low) / open) * 100 : 0;
  var closePct = open > 0 ? ((close - open) / open) * 100 : 0;
  var openPct = null;
  if (refData && refData.bars_1m && refData.bars_1m.length) {
    var prevClose = refData.bars_1m[refData.bars_1m.length - 1].c;
    if (prevClose > 0) openPct = ((open - prevClose) / prevClose) * 100;
  }
  var resamp = _simResample(bars, 60);
  if (!resamp) return null;
  return {
    openPct: openPct,
    closePct: closePct,
    rangePct: rangePct,
    prices: resamp.prices,
    ema9Above: resamp.ema9Above,
    vwapAbove: resamp.vwapAbove,
    date: analysisData.date || "",
    ticker: analysisData.ticker || ""
  };
}


function _simCosine(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  var dot = 0, na = 0, nb = 0;
  for (var i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na <= 0 || nb <= 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}


function _simHammingMatch(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  var match = 0;
  for (var i = 0; i < a.length; i++) { if (a[i] === b[i]) match++; }
  return match / a.length;
}



function _simScoreDetail(f1, f2) {
  if (!f1 || !f2) return { total: 0, openScore: 0, shapeScore: 0, posScore: 0 };
  
  var openScore = 0.5; 
  if (f1.openPct != null && f2.openPct != null) {
    var diff = Math.abs(f1.openPct - f2.openPct);
    openScore = Math.max(0, 1 - diff / 5);
  }
  
  var p1 = f1.prices, p2 = f2.prices;
  var m1 = 0, m2 = 0;
  for (var i = 0; i < p1.length; i++) { m1 += p1[i]; m2 += p2[i]; }
  m1 /= p1.length; m2 /= p2.length;
  var c1 = p1.map(function(x){ return x - m1; });
  var c2 = p2.map(function(x){ return x - m2; });
  var shapeScore = Math.max(0, (_simCosine(c1, c2) + 1) / 2); 
  
  var emaScore = _simHammingMatch(f1.ema9Above, f2.ema9Above);
  var vwapScore = _simHammingMatch(f1.vwapAbove, f2.vwapAbove);
  var posScore = (emaScore + vwapScore) / 2;
  var total = openScore * 0.3 + shapeScore * 0.5 + posScore * 0.2;
  return { total: total, openScore: openScore, shapeScore: shapeScore, posScore: posScore };
}


function _simScore(f1, f2) {
  return _simScoreDetail(f1, f2).total;
}



var _simFeatureMemCache = {}; 
var _simBulkFeaturesLoaded = false;   
var _simBulkFeaturesPromise = null;   

function _simLoadFeature(cfg, draftId) {
  if (_simFeatureMemCache[draftId]) return Promise.resolve(_simFeatureMemCache[draftId]);
  if (!cfg || !cfg.fbUrl) return Promise.resolve(null);
  
  var idbKey = "cafeat_" + draftId;
  return snIdbGet(idbKey).then(function(cachedIdb) {
    if (cachedIdb && cachedIdb.data) {
      _simFeatureMemCache[draftId] = cachedIdb.data;
      return cachedIdb.data;
    }
    
    var base = cfg.fbUrl.replace(/\/$/, "") + "/chart-annotator-drafts-features";
    var auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
    return fetch(base + "/" + encodeURIComponent(draftId) + ".json" + auth)
      .then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return _fbJsonTracked(r, "類似検索の特徴量"); })
      .then(function(j) {
        if (j) {
          _simFeatureMemCache[draftId] = j;
          try { snIdbSet(idbKey, { data: j, at: Date.now() }); } catch(_){}
        }
        return j;
      })
      .catch(function() { return null; });
  }).catch(function() {
    
    var base2 = cfg.fbUrl.replace(/\/$/, "") + "/chart-annotator-drafts-features";
    var auth2 = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
    return fetch(base2 + "/" + encodeURIComponent(draftId) + ".json" + auth2)
      .then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return _fbJsonTracked(r, "類似検索の特徴量"); })
      .then(function(j) { if (j) _simFeatureMemCache[draftId] = j; return j; })
      .catch(function() { return null; });
  });
}

function _simSaveFeature(cfg, draftId, featObj) {
  if (!cfg || !cfg.fbUrl) return Promise.resolve(false);
  var base = cfg.fbUrl.replace(/\/$/, "") + "/chart-annotator-drafts-features";
  var auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
  // 同一draftの cafeat_ レコードは f / events / patterns を3関数(_sim/_evt/_pat Ensure)が共有する。
  // 古いスナップショットから書き戻すと並行writerが入れた相手フィールドを消すため、
  // 直近memcacheにマージしてから保存して取りこぼしを防ぐ。2026-06-20
  featObj = Object.assign({}, _simFeatureMemCache[draftId] || {}, featObj);
  _simFeatureMemCache[draftId] = featObj;

  try { snIdbSet("cafeat_" + draftId, { data: featObj, at: Date.now() }); } catch(_){}
  return fetch(base + "/" + encodeURIComponent(draftId) + ".json" + auth, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(featObj)
  }).then(function(r){ return r.ok; }).catch(function(){ return false; });
}




function _simBulkLoadAllFeatures(cfg) {
  if (_simBulkFeaturesLoaded) return Promise.resolve();
  if (_simBulkFeaturesPromise) return _simBulkFeaturesPromise;
  if (!cfg || !cfg.fbUrl) return Promise.resolve();
  var base = cfg.fbUrl.replace(/\/$/, "") + "/chart-annotator-drafts-features";
  var auth = cfg.fbSecret ? ("?auth=" + encodeURIComponent(cfg.fbSecret)) : "";
  _simBulkFeaturesPromise = fetch(base + ".json" + auth)
    .then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return _fbJsonTracked(r, "類似検索の特徴量"); })
    .then(function(j) {
      if (j && typeof j === "object") {
        Object.keys(j).forEach(function(id) {
          if (j[id] && !_simFeatureMemCache[id]) {
            _simFeatureMemCache[id] = j[id];
            try { snIdbSet("cafeat_" + id, { data: j[id], at: Date.now() }); } catch(_){}
          }
        });
        console.log("[sim] bulk loaded features count=" + Object.keys(j).length);
      }
      _simBulkFeaturesLoaded = true;
      _simBulkFeaturesPromise = null;
    })
    .catch(function(e) {
      console.warn("[sim] bulk load failed, falling back to individual fetch:", e);
      _simBulkFeaturesPromise = null;
    });
  return _simBulkFeaturesPromise;
}




function _simEnsureFeature(cfg, meta, allMetaById) {
  var draftId = meta.id;
  var savedAt = meta.savedAt || 0;
  return _simLoadFeature(cfg, draftId).then(function(cached) {
    if (cached && cached.savedAt === savedAt && cached.f) {
      return cached.f;
    }
    return _caFetchDraftData(cfg, draftId).then(function(dd) {
      if (!dd || !dd.analysisData) return null;
      
      var prevMeta = _caFindPrevDraftMeta(allMetaById, meta.ticker || "", meta.analysisDate || "", "");
      var prevPromise = prevMeta ? _caFetchDraftData(cfg, prevMeta.id) : Promise.resolve(null);
      return prevPromise.then(function(prevDd) {
        var prevAnalysis = prevDd && prevDd.analysisData;
        var features = _simComputeFeatures(dd.analysisData, prevAnalysis);
        if (!features) return null;
        var obj = Object.assign({}, cached || { savedAt: savedAt }, { f: features, savedAt: savedAt });
        _simSaveFeature(cfg, draftId, obj);
        return features;
      });
    });
  });
}








var _EVT_ROUND_GRIDS = [50, 100, 1000];



function _evtDetectIndicatorCrosses(bars, indKey, eventPrefix) {
  if (!bars || bars.length < 2) return [];
  var out = [];
  for (var i = 1; i < bars.length; i++) {
    var p = bars[i-1], c = bars[i];
    var pv = p[indKey], cv = c[indKey];
    if (pv == null || cv == null) continue;
    
    var prevAbove = p.c >= pv;
    var curAbove = c.c >= cv;
    if (prevAbove && !curAbove) {
      out.push({ type: eventPrefix + "_cross_down", t: c.t, idx: i, price: c.c, prev_price: p.c, indicator: cv });
    } else if (!prevAbove && curAbove) {
      out.push({ type: eventPrefix + "_cross_up", t: c.t, idx: i, price: c.c, prev_price: p.c, indicator: cv });
    }
  }
  return out;
}



function _evtDetectRoundNumberCrosses(bars) {
  if (!bars || bars.length < 2) return [];
  var out = [];
  for (var i = 1; i < bars.length; i++) {
    var p = bars[i-1], c = bars[i];
    _EVT_ROUND_GRIDS.forEach(function(g) {
      
      var pf = Math.floor(p.c / g);
      var cf = Math.floor(c.c / g);
      if (pf < cf) {
        
        var round = (pf + 1) * g;
        out.push({ type: "round_cross_up", t: c.t, idx: i, price: c.c, round: round, grid: g });
      } else if (pf > cf) {
        var roundD = pf * g;
        out.push({ type: "round_cross_down", t: c.t, idx: i, price: c.c, round: roundD, grid: g });
      }
    });
  }
  return out;
}


function _evtDetectHighLowUpdates(bars) {
  if (!bars || bars.length < 1) return [];
  var out = [];
  var curH = bars[0].h, curL = bars[0].l;
  out.push({ type: "day_high_update", t: bars[0].t, idx: 0, price: curH });
  out.push({ type: "day_low_update", t: bars[0].t, idx: 0, price: curL });
  for (var i = 1; i < bars.length; i++) {
    if (bars[i].h > curH) {
      curH = bars[i].h;
      out.push({ type: "day_high_update", t: bars[i].t, idx: i, price: curH });
    }
    if (bars[i].l < curL) {
      curL = bars[i].l;
      out.push({ type: "day_low_update", t: bars[i].t, idx: i, price: curL });
    }
  }
  return out;
}


function _evtDetectVolumeSpikes(bars) {
  if (!bars || bars.length < 21) return [];
  var out = [];
  var SPIKE_RATIO = 2.0;
  var WIN = 20;
  for (var i = WIN; i < bars.length; i++) {
    var sum = 0;
    for (var j = i - WIN; j < i; j++) sum += (bars[j].v || 0);
    var avg = sum / WIN;
    if (avg > 0 && bars[i].v >= avg * SPIKE_RATIO) {
      out.push({ type: "volume_spike", t: bars[i].t, idx: i, price: bars[i].c, vol: bars[i].v, avg: avg });
    }
  }
  return out;
}


function _evtDetectConsecutiveCandles(bars) {
  if (!bars || bars.length < 3) return [];
  var out = [];
  var MIN_STREAK = 3;
  var streak = 0, streakUp = null;
  for (var i = 0; i < bars.length; i++) {
    var b = bars[i];
    var up = b.c >= b.o;
    if (streakUp === null || up === streakUp) {
      streakUp = up;
      streak++;
    } else {
      if (streak >= MIN_STREAK) {
        out.push({
          type: streakUp ? "consecutive_up" : "consecutive_down",
          t: bars[i-streak].t, idx: i - streak, end_idx: i - 1,
          len: streak,
          price: bars[i-1].c
        });
      }
      streakUp = up;
      streak = 1;
    }
  }
  
  if (streak >= MIN_STREAK) {
    out.push({
      type: streakUp ? "consecutive_up" : "consecutive_down",
      t: bars[bars.length - streak].t, idx: bars.length - streak, end_idx: bars.length - 1,
      len: streak,
      price: bars[bars.length - 1].c
    });
  }
  return out;
}


function _evtDetectOpenType(bars, refBars) {
  if (!bars || !bars.length) return [];
  var open = bars[0].o;
  if (!refBars || !refBars.length) {
    return [{ type: "open_no_prev", t: bars[0].t, idx: 0, price: open }];
  }
  var prevClose = refBars[refBars.length - 1].c;
  if (prevClose <= 0) return [];
  var pct = ((open - prevClose) / prevClose) * 100;
  var kind;
  if (pct >= 5) kind = "open_major_gu";
  else if (pct >= 3) kind = "open_medium_gu";
  else if (pct >= 1) kind = "open_minor_gu";
  else if (pct > -1) kind = "open_flat";
  else if (pct > -3) kind = "open_minor_gd";
  else if (pct > -5) kind = "open_medium_gd";
  else kind = "open_major_gd";
  return [{ type: kind, t: bars[0].t, idx: 0, price: open, prev_close: prevClose, pct: pct }];
}



function _evtDetectAll(analysisData, refData) {
  if (!analysisData || !analysisData.bars_1m || !analysisData.bars_1m.length) return [];
  var bars = analysisData.bars_1m;
  var refBars = refData && refData.bars_1m ? refData.bars_1m : null;
  var all = [];
  
  all = all.concat(_evtDetectIndicatorCrosses(bars, "ema9",   "ema9"));
  all = all.concat(_evtDetectIndicatorCrosses(bars, "ema22",  "ema22"));
  all = all.concat(_evtDetectIndicatorCrosses(bars, "ema50",  "ema50"));
  all = all.concat(_evtDetectIndicatorCrosses(bars, "ema200", "ema200"));
  
  all = all.concat(_evtDetectIndicatorCrosses(bars, "vwap", "vwap"));
  
  all = all.concat(_evtDetectRoundNumberCrosses(bars));
  
  all = all.concat(_evtDetectHighLowUpdates(bars));
  
  all = all.concat(_evtDetectVolumeSpikes(bars));
  
  all = all.concat(_evtDetectConsecutiveCandles(bars));
  
  all = all.concat(_evtDetectOpenType(bars, refBars));
  
  all.sort(function(a, b) {
    var ai = a.idx != null ? a.idx : 0;
    var bi = b.idx != null ? b.idx : 0;
    return ai - bi;
  });
  return all;
}














function _patDetectBreakdownReject(bars, indKey, indLabel) {
  if (!bars || bars.length < 4) return [];
  var out = [];
  for (var N = 1; N < bars.length - 2; N++) {
    var prev = bars[N - 1], cur = bars[N];
    var prevInd = prev[indKey], curInd = cur[indKey];
    if (prevInd == null || curInd == null) continue;
    
    if (!(prev.c >= prevInd && cur.c < curInd)) continue;
    
    for (var offs = 1; offs <= 2; offs++) {
      var ridx = N + offs;
      if (ridx >= bars.length - 1) break; 
      var rbar = bars[ridx];
      var rind = rbar[indKey];
      if (rind == null) continue;
      
      if (rbar.h <= rind) continue;
      
      if (rbar.c >= rind) continue;
      
      var conf = bars[ridx + 1];
      if (conf.c >= conf.o) continue;
      
      out.push({
        type: "pattern_breakdown_reject",
        indicator: indLabel,
        break_idx: N, break_t: cur.t, price_at_break: cur.c,
        reject_idx: ridx, reject_t: rbar.t,
        confirm_idx: ridx + 1, confirm_t: conf.t, price_at_confirm: conf.c
      });
      break; 
    }
  }
  return out;
}


function _patDetectAll(analysisData) {
  if (!analysisData || !analysisData.bars_1m || !analysisData.bars_1m.length) return [];
  var bars = analysisData.bars_1m;
  var all = [];
  
  all = all.concat(_patDetectBreakdownReject(bars, "ema9",   "ema9"));
  all = all.concat(_patDetectBreakdownReject(bars, "ema22",  "ema22"));
  all = all.concat(_patDetectBreakdownReject(bars, "ema50",  "ema50"));
  all = all.concat(_patDetectBreakdownReject(bars, "ema200", "ema200"));
  all = all.concat(_patDetectBreakdownReject(bars, "vwap",   "vwap"));
  
  all.sort(function(a, b) {
    var ai = a.break_idx != null ? a.break_idx : 0;
    var bi = b.break_idx != null ? b.break_idx : 0;
    return ai - bi;
  });
  return all;
}







function _evtEnsureEvents(cfg, meta, allMetaById) {
  var draftId = meta.id;
  var savedAt = meta.savedAt || 0;
  return _simLoadFeature(cfg, draftId).then(function(cached) {
    if (cached && cached.savedAt === savedAt && cached.events) {
      return cached.events;
    }
    return _caFetchDraftData(cfg, draftId).then(function(dd) {
      if (!dd || !dd.analysisData) return null;
      var prevMeta = _caFindPrevDraftMeta(allMetaById, meta.ticker || "", meta.analysisDate || "", "");
      var prevPromise = prevMeta ? _caFetchDraftData(cfg, prevMeta.id) : Promise.resolve(null);
      return prevPromise.then(function(prevDd) {
        var prevAnalysis = prevDd && prevDd.analysisData;
        var events = _evtDetectAll(dd.analysisData, prevAnalysis);
        
        var baseObj = cached || { savedAt: savedAt };
        var obj = Object.assign({}, baseObj, { events: events, savedAt: savedAt });
        _simSaveFeature(cfg, draftId, obj); 
        return events;
      });
    });
  });
}


function _patEnsurePatterns(cfg, meta) {
  var draftId = meta.id;
  var savedAt = meta.savedAt || 0;
  return _simLoadFeature(cfg, draftId).then(function(cached) {
    if (cached && cached.savedAt === savedAt && cached.patterns) {
      return cached.patterns;
    }
    return _caFetchDraftData(cfg, draftId).then(function(dd) {
      if (!dd || !dd.analysisData) return null;
      var patterns = _patDetectAll(dd.analysisData);
      var baseObj = cached || { savedAt: savedAt };
      var obj = Object.assign({}, baseObj, { patterns: patterns, savedAt: savedAt });
      _simSaveFeature(cfg, draftId, obj); 
      return patterns;
    });
  });
}


(function(){
  if (typeof window !== "undefined") {
    window._caDebugEvents = function(draftId) {
      
      var cfg = window._snCfg;
      if (!cfg || !cfg.fbUrl) {
        console.error("[evt debug] cfg が未設定です");
        return;
      }
      _caFetchMeta(cfg, false).then(function(allMeta) {
        var meta = null;
        for (var i = 0; i < allMeta.length; i++) {
          if (allMeta[i].id === draftId) { meta = allMeta[i]; break; }
        }
        if (!meta) { console.error("[evt debug] draft が見つかりません:", draftId); return; }
        return _evtEnsureEvents(cfg, meta, allMeta).then(function(events) {
          console.log("[evt debug] draft:", draftId, "(" + meta.name + ")");
          console.log("[evt debug] events count:", events ? events.length : 0);
          console.table(events);
          return events;
        });
      }).catch(function(e) {
        console.error("[evt debug] error:", e);
      });
    };
    
    window._caDebugPatterns = function(draftId) {
      var cfg = window._snCfg;
      if (!cfg || !cfg.fbUrl) {
        console.error("[pat debug] cfg が未設定です");
        return;
      }
      _caFetchMeta(cfg, false).then(function(allMeta) {
        var meta = null;
        for (var i = 0; i < allMeta.length; i++) {
          if (allMeta[i].id === draftId) { meta = allMeta[i]; break; }
        }
        if (!meta) { console.error("[pat debug] draft が見つかりません:", draftId); return; }
        return _patEnsurePatterns(cfg, meta).then(function(patterns) {
          console.log("[pat debug] draft:", draftId, "(" + meta.name + ")");
          console.log("[pat debug] patterns count:", patterns ? patterns.length : 0);
          console.table(patterns);
          return patterns;
        });
      }).catch(function(e) {
        console.error("[pat debug] error:", e);
      });
    };
  }
})();







var PATTERN_DEFS = [
  {
    id: "breakdown_reject",
    label: "底支え指標線下抜け→復帰否定→下落",
    description: "指標線(EMA/VWAP)を下抜け後、2本以内に復帰試行するも終値で戻れず次足が陰線"
  }
  
];

function PatternSearchDialog(_ref_psd) {
  var cfg = _ref_psd.cfg,
    custom = _ref_psd.custom,
    onClose = _ref_psd.onClose,
    onJumpDate = _ref_psd.onJumpDate;
  var _uPh = useState("picker"), _uPhS = _slicedToArray(_uPh, 2),
    phase = _uPhS[0], setPhase = _uPhS[1];
  var allStocksRaw = (custom && custom.stocks && custom.stocks.length > 0)
    ? custom.stocks : _DEF_STOCKS_FROZEN;
  
  var allStocks = allStocksRaw.filter(function(s){ return s !== "日経平均株価"; });
  
  var _uSS = useState(function() {
    try {
      var sv = JSON.parse(localStorage.getItem("sn_pattern_stocks") || "null");
      if (sv && Array.isArray(sv)) return sv.filter(function(s){ return allStocks.indexOf(s) !== -1; });
    } catch(e){}
    return allStocks.slice();
  });
  var selStocks = _uSS[0], setSelStocks = _uSS[1];
  useEffect(function(){
    try { localStorage.setItem("sn_pattern_stocks", JSON.stringify(selStocks)); } catch(e){}
  }, [selStocks]);
  
  var _uSP = useState(function() {
    try {
      var sv = JSON.parse(localStorage.getItem("sn_pattern_sel") || "null");
      if (sv && Array.isArray(sv)) return sv;
    } catch(e){}
    return PATTERN_DEFS.map(function(p){ return p.id; });
  });
  var selPatterns = _uSP[0], setSelPatterns = _uSP[1];
  useEffect(function(){
    try { localStorage.setItem("sn_pattern_sel", JSON.stringify(selPatterns)); } catch(e){}
  }, [selPatterns]);
  var _uPr = useState({ done: 0, total: 0 }), _uPrS = _slicedToArray(_uPr, 2),
    progress = _uPrS[0], setProgress = _uPrS[1];
  var _uRes = useState([]), _uResS = _slicedToArray(_uRes, 2),
    results = _uResS[0], setResults = _uResS[1];
  var _uErr = useState(null), _uErrS = _slicedToArray(_uErr, 2),
    err = _uErrS[0], setErr = _uErrS[1];
  useModalBack(true, onClose, "pat-search");
  var toggleStock = function(s) {
    setSelStocks(function(cur) {
      if (cur.indexOf(s) !== -1) return cur.filter(function(x){ return x !== s; });
      return cur.concat([s]);
    });
  };
  var togglePattern = function(pid) {
    setSelPatterns(function(cur) {
      if (cur.indexOf(pid) !== -1) return cur.filter(function(x){ return x !== pid; });
      return cur.concat([pid]);
    });
  };
  var selectAllStocks = function(){ setSelStocks(allStocks.slice()); };
  var selectNoneStocks = function(){ setSelStocks([]); };
  var runSearch = function() {
    if (!cfg || !cfg.fbUrl) { setErr(new Error("Firebase未設定")); setPhase("result"); return; }
    if (selPatterns.length === 0) { setErr(new Error("パターンを1つ以上選択してください")); setPhase("result"); return; }
    setPhase("searching");
    setProgress({ done: 0, total: 0 });
    _caFetchMeta(cfg, false).then(function(allMeta) {
      
      var stockInfoMap = {};
      selStocks.forEach(function(s){ stockInfoMap[s] = _caGetStockInfo(s, custom); });
      var matchStock = function(m) {
        for (var k in stockInfoMap) {
          var info = stockInfoMap[k];
          var codeStr = info.code ? String(info.code) : "";
          var caT = info.caTicker || "";
          if (caT && m.ticker === caT) return k;
          if (caT && m.name && String(m.name).indexOf(caT) >= 0) return k;
          if (codeStr && m.name && String(m.name).indexOf(codeStr) >= 0) return k;
          if (codeStr && m.ticker && String(m.ticker).indexOf(codeStr) >= 0) return k;
        }
        return null;
      };
      var targets = [];
      allMeta.forEach(function(m) {
        var s = matchStock(m);
        if (s) { m._matchedStock = s; targets.push(m); }
      });
      setProgress({ done: 0, total: targets.length });
      
      var CONC = 4;
      var hits = [];
      var idx = 0;
      function worker() {
        if (idx >= targets.length) return Promise.resolve();
        var my = idx++;
        var m = targets[my];
        return _patEnsurePatterns(cfg, m).then(function(patterns) {
          if (patterns && patterns.length) {
            
            var filtered = patterns.filter(function(p) {
              
              var pid = String(p.type || "").replace(/^pattern_/, "");
              return selPatterns.indexOf(pid) !== -1;
            });
            if (filtered.length) {
              hits.push({ meta: m, patterns: filtered });
            }
          }
          setProgress(function(p){ return { done: p.done + 1, total: p.total }; });
          return worker();
        }).catch(function() {
          setProgress(function(p){ return { done: p.done + 1, total: p.total }; });
          return worker();
        });
      }
      var workers = [];
      for (var w = 0; w < CONC; w++) workers.push(worker());
      return Promise.all(workers).then(function() {
        
        hits.sort(function(a, b) {
          var aa = String(a.meta.analysisDate || "").replace(/-/g, "");
          var bb = String(b.meta.analysisDate || "").replace(/-/g, "");
          if (aa !== bb) return bb.localeCompare(aa);
          return (b.meta.savedAt || 0) - (a.meta.savedAt || 0);
        });
        return hits;
      });
    }).then(function(hits) {
      setResults(hits);
      setPhase("result");
    }).catch(function(e) {
      console.warn("[pat] failed:", e);
      setErr(e);
      setPhase("result");
    });
  };
  var backdropStyle = {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
    zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center",
    padding: 16
  };
  var panelStyle = {
    background: "#fff", borderRadius: 12, padding: 20,
    maxWidth: 720, width: "100%", maxHeight: "90vh", overflowY: "auto"
  };
  return React.createElement("div", {
    onClick: function(){ onClose && onClose(); },
    style: backdropStyle
  }, React.createElement("div", {
    onClick: function(e){ e.stopPropagation(); },
    style: panelStyle
  },
    phase === "picker" && React.createElement("div", null,
      React.createElement("div", { style: { fontSize: 18, fontWeight: 700, marginBottom: 6 } }, "\uD83E\uDDE9 \u30D1\u30BF\u30FC\u30F3\u691C\u7D22"),
      React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12, lineHeight: 1.6 } },
        "\u691C\u7D22\u3057\u305F\u3044\u30D1\u30BF\u30FC\u30F3\u3068\u6BD4\u8F03\u5BFE\u8C61\u306E\u9298\u67C4\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002"
      ),
      React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: "#444", marginBottom: 8 } }, "\u30D1\u30BF\u30FC\u30F3"),
      React.createElement("div", {
        style: { display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }
      },
        PATTERN_DEFS.map(function(p) {
          var on = selPatterns.indexOf(p.id) !== -1;
          return React.createElement("label", {
            key: p.id,
            style: {
              display: "flex", alignItems: "flex-start", gap: 8,
              padding: "10px 12px", background: on ? "#FFF7ED" : "#f5f4f0",
              border: on ? "1.5px solid #FDBA74" : "1px solid #e0ddd6",
              borderRadius: 7, cursor: "pointer",
              userSelect: "none"
            }
          },
            React.createElement("input", {
              type: "checkbox", checked: on, onChange: function(){ togglePattern(p.id); },
              style: { cursor: "pointer", marginTop: 2 }
            }),
            React.createElement("div", { style: { flex: 1 } },
              React.createElement("div", { style: { fontSize: 13, fontWeight: 600, color: on ? "#C2410C" : "#333" } }, p.label),
              React.createElement("div", { style: { fontSize: 11, color: "#888", marginTop: 2, lineHeight: 1.5 } }, p.description)
            )
          );
        })
      ),
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 } },
        React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#444", flex: 1 } }, "\u5BFE\u8C61\u9298\u67C4"),
        React.createElement("button", {
          onClick: selectAllStocks,
          style: { padding: "4px 10px", fontSize: 11, fontWeight: 600, background: "#EEF2FF", color: "#4F46E5", border: "1px solid #C7D2FE", borderRadius: 5, cursor: "pointer" }
        }, "\u3059\u3079\u3066\u9078\u629E"),
        React.createElement("button", {
          onClick: selectNoneStocks,
          style: { padding: "4px 10px", fontSize: 11, fontWeight: 600, background: "#fff", color: "#888", border: "1px solid #ddd", borderRadius: 5, cursor: "pointer" }
        }, "\u3059\u3079\u3066\u89E3\u9664")
      ),
      React.createElement("div", {
        style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 6, marginBottom: 16 }
      },
        allStocks.map(function(s) {
          var on = selStocks.indexOf(s) !== -1;
          return React.createElement("label", {
            key: s,
            style: {
              display: "flex", alignItems: "center", gap: 6,
              padding: "6px 10px", background: on ? "#EEF2FF" : "#f5f4f0",
              border: on ? "1.5px solid #6366F1" : "1px solid #e0ddd6",
              borderRadius: 6, cursor: "pointer", fontSize: 13,
              fontWeight: on ? 600 : 500, color: on ? "#4F46E5" : "#555",
              userSelect: "none"
            }
          },
            React.createElement("input", {
              type: "checkbox", checked: on, onChange: function(){ toggleStock(s); },
              style: { cursor: "pointer" }
            }),
            React.createElement("span", {
              style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
            }, s)
          );
        })
      ),
      React.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end" } },
        React.createElement("button", {
          onClick: onClose,
          style: { padding: "8px 16px", fontSize: 13, fontWeight: 600, background: "#f5f4f0", color: "#555", border: "1px solid #ccc", borderRadius: 7, cursor: "pointer", minHeight: IS_TOUCH ? 40 : 32 }
        }, "\u30AD\u30E3\u30F3\u30BB\u30EB"),
        React.createElement("button", {
          onClick: runSearch,
          disabled: selStocks.length === 0 || selPatterns.length === 0,
          style: {
            padding: "8px 18px", fontSize: 13, fontWeight: 700,
            background: (selStocks.length === 0 || selPatterns.length === 0) ? "#ccc" : "#C2410C",
            color: "#fff", border: "none", borderRadius: 7,
            cursor: (selStocks.length === 0 || selPatterns.length === 0) ? "not-allowed" : "pointer",
            minHeight: IS_TOUCH ? 40 : 32
          }
        }, "\u691C\u7D22\u958B\u59CB")
      )
    ),
    phase === "searching" && React.createElement("div", { style: { padding: "40px 10px", textAlign: "center" } },
      React.createElement("div", { style: { fontSize: 16, fontWeight: 700, marginBottom: 14 } }, "\u691C\u7D22\u4E2D..."),
      React.createElement("div", { style: { fontSize: 13, color: "#888", marginBottom: 10 } },
        progress.total > 0
          ? (progress.done + " / " + progress.total + " (" + Math.round(progress.done / progress.total * 100) + "%)")
          : "\u6E96\u5099\u4E2D..."
      ),
      progress.total > 0 && React.createElement("div", {
        style: { height: 8, background: "#f0eeea", borderRadius: 4, overflow: "hidden" }
      }, React.createElement("div", {
        style: { height: "100%", width: Math.round(progress.done / progress.total * 100) + "%", background: "#C2410C", transition: "width 0.2s" }
      }))
    ),
    phase === "result" && React.createElement("div", null,
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" } },
        React.createElement("div", { style: { fontSize: 18, fontWeight: 700, flex: 1 } }, "\uD83E\uDDE9 \u691C\u7D22\u7D50\u679C (" + results.length + "\u4EF6)"),
        React.createElement("button", {
          onClick: function(){ setResults([]); setErr(null); setPhase("picker"); },
          style: { padding: "6px 12px", fontSize: 12, fontWeight: 600, background: "#f5f4f0", color: "#555", border: "1px solid #ccc", borderRadius: 6, cursor: "pointer" }
        }, "\u26A1 \u6761\u4EF6\u3092\u5909\u66F4")
      ),
      err ? React.createElement("div", { style: { padding: 20, color: "#C0392B", fontSize: 13 } },
        "\u30A8\u30E9\u30FC: " + (err.message || String(err))
      ) : results.length === 0 ? React.createElement("div", { style: { padding: 20, color: "#888", fontSize: 13, textAlign: "center" } },
        "\u30D1\u30BF\u30FC\u30F3\u306B\u4E00\u81F4\u3059\u308B\u30C1\u30E3\u30FC\u30C8\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F"
      ) : React.createElement("div", {
        style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }
      },
        results.map(function(r) {
          var m = r.meta;
          var draftId = m.id;
          var info = m._matchedStock ? _caGetStockInfo(m._matchedStock, custom) : null;
          
          var typeCount = {};
          r.patterns.forEach(function(p) {
            var key = String(p.type || "").replace(/^pattern_/, "");
            if (!typeCount[key]) typeCount[key] = [];
            typeCount[key].push(p);
          });
          return React.createElement("div", {
            key: m.id,
            style: { background: "#fff", border: "1px solid #e0ddd6", borderRadius: 8, overflow: "hidden" }
          },
            React.createElement("div", {
              style: { padding: "6px 10px", background: "#f8f7f4", borderBottom: "1px solid #eee", display: "flex", alignItems: "center", gap: 6 }
            },
              React.createElement("span", { style: { fontSize: 11, color: "#444", fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                (m._matchedStock || "?") + " \u00B7 " + (_caResolveDate(m) || "?")
              ),
              React.createElement("span", {
                style: { fontSize: 10, color: "#fff", background: "#C2410C", padding: "2px 8px", borderRadius: 10, fontWeight: 700 }
              }, r.patterns.length + "\u4EF6")
            ),
            m.thumbUrl
              ? React.createElement(CaThumbImg, {
                  url: m.thumbUrl,
                  style: { width: "100%", display: "block", background: "#f5f4f0", objectFit: "contain", maxHeight: 140 }
                })
              : React.createElement("div", {
                  style: { width: "100%", height: 80, background: "#f5f4f0", display: "flex", alignItems: "center", justifyContent: "center", color: "#bbb", fontSize: 12 }
                }, "(\u30B5\u30E0\u30CD\u306A\u3057)"),
            React.createElement("div", {
              style: { padding: "6px 10px", fontSize: 10, color: "#666", lineHeight: 1.5, borderTop: "1px solid #eee" }
            },
              Object.keys(typeCount).map(function(tk) {
                var pdef = null;
                for (var pi = 0; pi < PATTERN_DEFS.length; pi++) { if (PATTERN_DEFS[pi].id === tk) { pdef = PATTERN_DEFS[pi]; break; } }
                var lbl = pdef ? pdef.label : tk;
                var items = typeCount[tk];
                
                var info = items.map(function(p) {
                  return (p.indicator || "") + "@" + (p.break_t || "?");
                }).join(", ");
                return React.createElement("div", { key: tk, style: { marginBottom: 3 } },
                  React.createElement("span", { style: { fontWeight: 700, color: "#C2410C" } }, "\u25CF "),
                  React.createElement("span", { style: { fontWeight: 600 } }, lbl),
                  React.createElement("div", { style: { color: "#888", fontSize: 10, marginLeft: 12 } }, info)
                );
              })
            ),
            React.createElement("div", {
              style: { display: "flex", gap: 4, padding: 6, borderTop: "1px solid #eee" }
            },
              React.createElement("button", {
                onClick: function() {
                  var rd = _caResolveDate(m);
                  if (info && info.code && rd) {
                    _caOpen(info.code, rd, draftId);
                  } else {
                    window._snAlert("\u3053\u306E\u5206\u6790\u30C7\u30FC\u30BF\u306E\u65E5\u4ED8\u60C5\u5831\u304C\u53D6\u5F97\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F");
                  }
                },
                style: { flex: 1, padding: "6px 4px", fontSize: 10, fontWeight: 600,
                  background: "#EEF2FF", color: "#4F46E5",
                  border: "1px solid #C7D2FE", borderRadius: 5, cursor: "pointer" }
              }, "\u5206\u6790\u3092\u958B\u304F"),
              React.createElement("button", {
                onClick: function() {
                  var rd = _caResolveDate(m);
                  if (!rd) {
                    window._snAlert("\u3053\u306E\u5206\u6790\u30C7\u30FC\u30BF\u306E\u65E5\u4ED8\u60C5\u5831\u304C\u53D6\u5F97\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F");
                    return;
                  }
                  onJumpDate && onJumpDate(rd, m._matchedStock, "trades");
                  onClose && onClose();
                },
                style: { flex: 1, padding: "6px 4px", fontSize: 10, fontWeight: 600,
                  background: "#fff", color: "#555",
                  border: "1px solid #ccc", borderRadius: 5, cursor: "pointer" }
              }, "\u3053\u306E\u65E5\u306E\u8A18\u9332")
            )
          );
        })
      ),
      React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: 16 } },
        React.createElement("button", {
          onClick: onClose,
          style: { padding: "8px 18px", fontSize: 13, fontWeight: 600, background: "#f5f4f0", color: "#555", border: "1px solid #ccc", borderRadius: 7, cursor: "pointer" }
        }, "\u9589\u3058\u308B")
      )
    )
  ));
}




function SimilarSearchDialog(_ref_ssd) {
  var cfg = _ref_ssd.cfg,
    custom = _ref_ssd.custom,
    originDraftId = _ref_ssd.originDraftId,
    originStock = _ref_ssd.originStock,
    originDate = _ref_ssd.originDate,
    onClose = _ref_ssd.onClose,
    onJumpDate = _ref_ssd.onJumpDate;
  
  var _uP = useState("picker"), _uPS = _slicedToArray(_uP, 2),
    phase = _uPS[0], setPhase = _uPS[1];
  var allStocksRaw = (custom && custom.stocks && custom.stocks.length > 0)
    ? custom.stocks : _DEF_STOCKS_FROZEN;
  
  var allStocks = allStocksRaw.filter(function(s){ return s !== "日経平均株価"; });
  
  var _uSS = useState(function() {
    if (originStock && originStock !== "日経平均株価" && allStocks.indexOf(originStock) !== -1) {
      return [originStock];
    }
    return allStocks.slice();
  });
  var selStocks = _uSS[0], setSelStocks = _uSS[1];
  var _uPr = useState({ done: 0, total: 0 }), _uPrS = _slicedToArray(_uPr, 2),
    progress = _uPrS[0], setProgress = _uPrS[1];
  var _uRes = useState([]), _uResS = _slicedToArray(_uRes, 2),
    results = _uResS[0], setResults = _uResS[1];
  var _uErr = useState(null), _uErrS = _slicedToArray(_uErr, 2),
    err = _uErrS[0], setErr = _uErrS[1];
  var _uOri = useState(null), _uOriS = _slicedToArray(_uOri, 2),
    originMetaState = _uOriS[0], setOriginMetaState = _uOriS[1];
  var _uSort = useState("score"), _uSortS = _slicedToArray(_uSort, 2),
    sortMode = _uSortS[0], setSortMode = _uSortS[1];
  useModalBack(true, onClose, "sim-search");
  var toggleStock = function(s) {
    setSelStocks(function(cur) {
      if (cur.indexOf(s) !== -1) return cur.filter(function(x){ return x !== s; });
      return cur.concat([s]);
    });
  };
  var selectAll = function() { setSelStocks(allStocks.slice()); };
  var selectNone = function() { setSelStocks([]); };
  var runSearch = function() {
    if (!cfg || !cfg.fbUrl) { setErr(new Error("Firebase未設定")); setPhase("result"); return; }
    if (!originDraftId) { setErr(new Error("起点のチャート分析データが見つかりません")); setPhase("result"); return; }
    setPhase("searching");
    setProgress({ done: 0, total: 0 });
    _caFetchMeta(cfg, false).then(function(allMeta) {
      
      var originMeta = null;
      for (var i = 0; i < allMeta.length; i++) {
        if (allMeta[i].id === originDraftId) { originMeta = allMeta[i]; break; }
      }
      if (!originMeta) { throw new Error("起点 draft が見つかりません: " + originDraftId); }
      setOriginMetaState(originMeta);
      
      
      var stockInfoMap = {};
      selStocks.forEach(function(s){ stockInfoMap[s] = _caGetStockInfo(s, custom); });
      var originDateNorm = String(originMeta.analysisDate || originDate || "").replace(/-/g, "");
      var isTargetMeta = function(m) {
        
        if (m.id === originDraftId) return false;
        
        var mad = String(m.analysisDate || "").replace(/-/g, "");
        
        var matchedStock = null;
        for (var k in stockInfoMap) {
          var info = stockInfoMap[k];
          var codeStr = info.code ? String(info.code) : "";
          var caT = info.caTicker || "";
          if (caT && m.ticker === caT) { matchedStock = k; break; }
          if (caT && m.name && String(m.name).indexOf(caT) >= 0) { matchedStock = k; break; }
          if (codeStr && m.name && String(m.name).indexOf(codeStr) >= 0) { matchedStock = k; break; }
          if (codeStr && m.ticker && String(m.ticker).indexOf(codeStr) >= 0) { matchedStock = k; break; }
        }
        if (!matchedStock) return false;
        
        if (mad && mad === originDateNorm && matchedStock === originStock) return false;
        m._matchedStock = matchedStock;
        return true;
      };
      var targets = allMeta.filter(isTargetMeta);
      setProgress({ done: 0, total: targets.length + 1 });
      
      return _simBulkLoadAllFeatures(cfg).then(function() {
      return _simEnsureFeature(cfg, originMeta, allMeta).then(function(originFeat) {
        if (!originFeat) throw new Error("起点の特徴量を計算できませんでした");
        setProgress(function(p){ return { done: 1, total: p.total }; });
        
        var CONC = 4;
        var scored = [];
        var idx = 0;
        function worker() {
          if (idx >= targets.length) return Promise.resolve();
          var my = idx++;
          var m = targets[my];
          return _simEnsureFeature(cfg, m, allMeta).then(function(feat) {
            if (feat) {
              var detail = _simScoreDetail(originFeat, feat);
              scored.push({ meta: m, feat: feat, score: detail.total, detail: detail });
            }
            setProgress(function(p){ return { done: p.done + 1, total: p.total }; });
            return worker();
          }).catch(function() {
            setProgress(function(p){ return { done: p.done + 1, total: p.total }; });
            return worker();
          });
        }
        var workers = [];
        for (var w = 0; w < CONC; w++) workers.push(worker());
        return Promise.all(workers).then(function() {
          scored.sort(function(a, b){ return b.score - a.score; });
          return scored.slice(0, 30); 
        });
      });
      }); 
    }).then(function(scored) {
      setResults(scored);
      setPhase("result");
    }).catch(function(e) {
      console.warn("[similar] failed:", e);
      setErr(e);
      setPhase("result");
    });
  };
  
  var displayed = (function() {
    var r = results.slice();
    if (sortMode === "date") {
      r.sort(function(a, b) {
        var aa = String(a.meta.analysisDate || "").replace(/-/g, "");
        var bb = String(b.meta.analysisDate || "").replace(/-/g, "");
        return bb.localeCompare(aa);
      });
    }
    return r.slice(0, 10);
  })();
  var backdropStyle = {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
    zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center",
    padding: 16
  };
  var panelStyle = {
    background: "#fff", borderRadius: 12, padding: 20,
    maxWidth: 640, width: "100%", maxHeight: "90vh", overflowY: "auto"
  };
  return React.createElement("div", {
    onClick: function(){ onClose && onClose(); },
    style: backdropStyle
  }, React.createElement("div", {
    onClick: function(e){ e.stopPropagation(); },
    style: panelStyle
  },
    phase === "picker" && React.createElement("div", null,
      React.createElement("div", { style: { fontSize: 18, fontWeight: 700, marginBottom: 6 } }, "\uD83D\uDD0D \u985E\u4F3C\u30C1\u30E3\u30FC\u30C8\u691C\u7D22"),
      React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 12, lineHeight: 1.6 } }, "\u6BD4\u8F03\u5BFE\u8C61\u306E\u9298\u67C4\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002\u91CD\u307F: \u5BC4\u308A\u4ED8\u304D30% + \u5024\u52D5\u304D\u5F62\u72B650% + EMA/VWAP\u4F4D\u7F6E20%"),
      React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 10 } },
        React.createElement("button", {
          onClick: selectAll,
          style: { padding: "4px 10px", fontSize: 11, fontWeight: 600, background: "#EEF2FF", color: "#4F46E5", border: "1px solid #C7D2FE", borderRadius: 5, cursor: "pointer" }
        }, "\u3059\u3079\u3066\u9078\u629E"),
        React.createElement("button", {
          onClick: selectNone,
          style: { padding: "4px 10px", fontSize: 11, fontWeight: 600, background: "#fff", color: "#888", border: "1px solid #ddd", borderRadius: 5, cursor: "pointer" }
        }, "\u3059\u3079\u3066\u89E3\u9664")
      ),
      React.createElement("div", {
        style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 6, marginBottom: 16 }
      },
        allStocks.map(function(s) {
          var on = selStocks.indexOf(s) !== -1;
          return React.createElement("label", {
            key: s,
            style: {
              display: "flex", alignItems: "center", gap: 6,
              padding: "6px 10px", background: on ? "#EEF2FF" : "#f5f4f0",
              border: on ? "1.5px solid #6366F1" : "1px solid #e0ddd6",
              borderRadius: 6, cursor: "pointer", fontSize: 13,
              fontWeight: on ? 600 : 500, color: on ? "#4F46E5" : "#555",
              userSelect: "none"
            }
          },
            React.createElement("input", {
              type: "checkbox", checked: on, onChange: function(){ toggleStock(s); },
              style: { cursor: "pointer" }
            }),
            React.createElement("span", {
              style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
            }, s)
          );
        })
      ),
      React.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end" } },
        React.createElement("button", {
          onClick: onClose,
          style: { padding: "8px 16px", fontSize: 13, fontWeight: 600, background: "#f5f4f0", color: "#555", border: "1px solid #ccc", borderRadius: 7, cursor: "pointer", minHeight: IS_TOUCH ? 40 : 32 }
        }, "\u30AD\u30E3\u30F3\u30BB\u30EB"),
        React.createElement("button", {
          onClick: runSearch,
          disabled: selStocks.length === 0,
          style: {
            padding: "8px 18px", fontSize: 13, fontWeight: 700,
            background: selStocks.length === 0 ? "#ccc" : "#6366F1",
            color: "#fff", border: "none", borderRadius: 7,
            cursor: selStocks.length === 0 ? "not-allowed" : "pointer",
            minHeight: IS_TOUCH ? 40 : 32
          }
        }, "\u691C\u7D22\u958B\u59CB")
      )
    ),
    phase === "searching" && React.createElement("div", { style: { padding: "40px 10px", textAlign: "center" } },
      React.createElement("div", { style: { fontSize: 16, fontWeight: 700, marginBottom: 14 } }, "\u691C\u7D22\u4E2D..."),
      React.createElement("div", { style: { fontSize: 13, color: "#888", marginBottom: 10 } },
        progress.total > 0
          ? (progress.done + " / " + progress.total + " (" + Math.round(progress.done / progress.total * 100) + "%)")
          : "\u6E96\u5099\u4E2D..."
      ),
      progress.total > 0 && React.createElement("div", {
        style: { height: 8, background: "#f0eeea", borderRadius: 4, overflow: "hidden", marginBottom: 20 }
      }, React.createElement("div", {
        style: { height: "100%", width: Math.round(progress.done / progress.total * 100) + "%", background: "#6366F1", transition: "width 0.2s" }
      })),
      React.createElement("div", { style: { fontSize: 11, color: "#aaa", lineHeight: 1.6 } },
        "\u521D\u56DE\u691C\u7D22\u306F\u5168draft\u306E\u7279\u5FB4\u91CF\u3092\u8A08\u7B97\u3059\u308B\u305F\u3081\u6642\u9593\u304C\u304B\u304B\u308A\u307E\u3059\u3002",
        React.createElement("br", null),
        "2\u56DE\u76EE\u4EE5\u964D\u306F\u9AD8\u901F\u5316\u3055\u308C\u307E\u3059\u3002"
      )
    ),
    phase === "result" && React.createElement("div", null,
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" } },
        React.createElement("div", { style: { fontSize: 18, fontWeight: 700, flex: 1 } }, "\uD83D\uDD0D \u691C\u7D22\u7D50\u679C"),
        React.createElement("button", {
          onClick: function(){ setResults([]); setErr(null); setOriginMetaState(null); setPhase("picker"); },
          style: { padding: "6px 12px", fontSize: 12, fontWeight: 600, background: "#f5f4f0", color: "#555", border: "1px solid #ccc", borderRadius: 6, cursor: "pointer" }
        }, "\u26A1 \u6761\u4EF6\u3092\u5909\u66F4")
      ),
      
      originMetaState && React.createElement("div", {
        style: {
          background: "#fff", border: "2px solid #6366F1", borderRadius: 10,
          padding: 8, marginBottom: 14
        }
      },
        React.createElement("div", {
          style: { fontSize: 10, color: "#6366F1", fontWeight: 700, letterSpacing: 1, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }
        },
          React.createElement("span", null, "\uD83D\uDCCD \u8D77\u70B9\u30C1\u30E3\u30FC\u30C8"),
          React.createElement("span", { style: { color: "#888", fontWeight: 500 } },
            (originStock || "?") + " \u00B7 " + (_caResolveDate(originMetaState) || originDate || "?")
          )
        ),
        originMetaState.thumbUrl
          ? React.createElement(CaThumbImg, {
              url: originMetaState.thumbUrl,
              style: { width: "100%", display: "block", background: "#f5f4f0", objectFit: "contain", maxHeight: 200, borderRadius: 6 }
            })
          : React.createElement("div", {
              style: { width: "100%", height: 120, background: "#f5f4f0", display: "flex", alignItems: "center", justifyContent: "center", color: "#bbb", fontSize: 12, borderRadius: 6 }
            }, "(\u30B5\u30E0\u30CD\u306A\u3057)")
      ),
      err ? React.createElement("div", { style: { padding: 20, color: "#C0392B", fontSize: 13 } },
        "\u30A8\u30E9\u30FC: " + (err.message || String(err))
      ) : displayed.length === 0 ? React.createElement("div", { style: { padding: 20, color: "#888", fontSize: 13, textAlign: "center" } },
        "\u985E\u4F3C\u30C1\u30E3\u30FC\u30C8\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F"
      ) : React.createElement(React.Fragment, null,
        React.createElement("div", {
          style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }
        },
          displayed.map(function(r, i) {
            var m = r.meta;
            var scorePct = Math.round(r.score * 100);
            var draftId = m.id;
            var info = m._matchedStock ? _caGetStockInfo(m._matchedStock, custom) : null;
            return React.createElement("div", {
              key: m.id,
              style: { background: "#fff", border: "1px solid #e0ddd6", borderRadius: 8, overflow: "hidden" }
            },
              React.createElement("div", {
                style: { padding: "6px 10px", background: "#f8f7f4", borderBottom: "1px solid #eee", display: "flex", alignItems: "center", gap: 6 }
              },
                React.createElement("span", { style: { fontSize: 10, color: "#888", fontWeight: 700 } }, "#" + (i + 1)),
                React.createElement("span", { style: { fontSize: 11, color: "#444", fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                  (m._matchedStock || "?") + " · " + (_caResolveDate(m) || "?")
                ),
                React.createElement("span", {
                  style: { fontSize: 11, fontWeight: 700, color: scorePct >= 80 ? "#2E7D32" : scorePct >= 60 ? "#EF6C00" : "#888" }
                }, scorePct + "%")
              ),
              m.thumbUrl
                ? React.createElement(CaThumbImg, {
                    url: m.thumbUrl,
                    style: { width: "100%", display: "block", background: "#f5f4f0", objectFit: "contain", maxHeight: 160 }
                  })
                : React.createElement("div", {
                    style: { width: "100%", height: 100, background: "#f5f4f0", display: "flex", alignItems: "center", justifyContent: "center", color: "#bbb", fontSize: 12 }
                  }, "(\u30B5\u30E0\u30CD\u306A\u3057)"),
              r.detail && React.createElement("div", {
                style: { padding: "4px 10px", fontSize: 10, color: "#666", borderTop: "1px solid #eee", display: "flex", gap: 6, justifyContent: "space-around", background: "#fafaf8" }
              },
                (function() {
                  var rows = [
                    { label: "\u5BC4\u308A\u4ED8\u304D", val: r.detail.openScore, weight: "30%" },
                    { label: "\u5024\u52D5\u304D\u5F62\u72B6", val: r.detail.shapeScore, weight: "50%" },
                    { label: "EMA\u30FBVWAP\u4F4D\u7F6E", val: r.detail.posScore, weight: "20%" }
                  ];
                  return rows.map(function(row) {
                    var pct = Math.round(row.val * 100);
                    var col = pct >= 80 ? "#2E7D32" : pct >= 60 ? "#EF6C00" : "#888";
                    return React.createElement("span", {
                      key: row.label,
                      title: row.label + " (\u91CD\u307F" + row.weight + ")",
                      style: { display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.2 }
                    },
                      React.createElement("span", { style: { fontSize: 9, color: "#999" } }, row.label),
                      React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: col } }, pct + "%")
                    );
                  });
                })()
              ),
              React.createElement("div", {
                style: { display: "flex", gap: 4, padding: 6, borderTop: "1px solid #eee" }
              },
                React.createElement("button", {
                  onClick: function() {
                    var rd = _caResolveDate(m);
                    if (info && info.code && rd) {
                      _caOpen(info.code, rd, draftId);
                    } else {
                      window._snAlert("\u3053\u306E\u5206\u6790\u30C7\u30FC\u30BF\u306E\u65E5\u4ED8\u60C5\u5831\u304C\u53D6\u5F97\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F");
                    }
                  },
                  style: { flex: 1, padding: "6px 4px", fontSize: 10, fontWeight: 600,
                    background: "#EEF2FF", color: "#4F46E5",
                    border: "1px solid #C7D2FE", borderRadius: 5, cursor: "pointer" }
                }, "\u5206\u6790\u3092\u958B\u304F"),
                React.createElement("button", {
                  onClick: function() {
                    var rd = _caResolveDate(m);
                    if (!rd) {
                      window._snAlert("\u3053\u306E\u5206\u6790\u30C7\u30FC\u30BF\u306E\u65E5\u4ED8\u60C5\u5831\u304C\u53D6\u5F97\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F");
                      return;
                    }
                    onJumpDate && onJumpDate(rd, m._matchedStock, "trades");
                    onClose && onClose();
                  },
                  style: { flex: 1, padding: "6px 4px", fontSize: 10, fontWeight: 600,
                    background: "#fff", color: "#555",
                    border: "1px solid #ccc", borderRadius: 5, cursor: "pointer" }
                }, "\u3053\u306E\u65E5\u306E\u8A18\u9332")
              )
            );
          })
        )
      ),
      React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: 16 } },
        React.createElement("button", {
          onClick: onClose,
          style: { padding: "8px 18px", fontSize: 13, fontWeight: 600, background: "#f5f4f0", color: "#555", border: "1px solid #ccc", borderRadius: 7, cursor: "pointer" }
        }, "\u9589\u3058\u308B")
      )
    )
  ));
}




function CAChartSection(_ref_cac) {
  var stock = _ref_cac.stock,
    date = _ref_cac.date,
    custom = _ref_cac.custom,
    cfg = _ref_cac.cfg,
    onAutoDetect = _ref_cac.onAutoDetect,
    onSimilarSearch = _ref_cac.onSimilarSearch,
    onPatternSearch = _ref_cac.onPatternSearch;
  var info = _caGetStockInfo(stock, custom);
  var _uS1 = useState({ loading: true, list: [], err: null }),
    _uS2 = _slicedToArray(_uS1, 2),
    state = _uS2[0], setState = _uS2[1];
  var _uS3 = useState(0),
    _uS4 = _slicedToArray(_uS3, 2),
    refreshN = _uS4[0], setRefreshN = _uS4[1];

  useEffect(function() {
    if (!info.caTicker) {
      setState({ loading: false, list: [], err: null });
      return;
    }
    if (!cfg || !cfg.fbUrl) {
      setState({ loading: false, list: [], err: new Error("Firebase未設定") });
      return;
    }
    setState(function(s) { return Object.assign({}, s, { loading: true }); });
    _caFetchMeta(cfg, refreshN > 0)
      .then(function(all) {
        var filtered = _caFilterByStockDate(all, info.caTicker, date, info.code);
        setState({ loading: false, list: filtered, err: null });
      })
      .catch(function(e) {
        setState({ loading: false, list: [], err: e });
      });
  }, [stock, date, refreshN, cfg && cfg.fbUrl]);

  var openTop = function() { _caOpen(info.code, date); };

  return React.createElement("div", {
    style: { background: "#f8f7f4", borderRadius: 10, padding: 14, marginBottom: 12 }
  },
    React.createElement("div", {
      style: { fontSize: 13, fontWeight: 700, color: "#444", marginBottom: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }
    },
      React.createElement("span", null, "\uD83D\uDCD0 \u30C1\u30E3\u30FC\u30C8\u5206\u6790"),
      info.code && React.createElement("span", {
        style: { fontSize: 11, color: "#999", fontWeight: 500 }
      }, "(" + info.code + ")"),
      React.createElement("button", {
        onClick: openTop,
        style: {
          marginLeft: "auto", padding: "5px 10px", fontSize: 11, fontWeight: 600,
          background: "#6366F1", color: "#fff", border: "none",
          borderRadius: 5, cursor: "pointer"
        }
      }, "\uD83D\uDD17 \u5206\u6790\u30C4\u30FC\u30EB\u3092\u958B\u304F"),
      onPatternSearch && React.createElement("button", {
        onClick: function(){ onPatternSearch(); },
        title: "パターン検索（全銘柄横断）",
        style: {
          padding: "5px 10px", fontSize: 11, fontWeight: 600,
          background: "#FFF7ED", color: "#C2410C",
          border: "1px solid #FDBA74", borderRadius: 5, cursor: "pointer"
        }
      }, "\uD83E\uDDE9 \u30D1\u30BF\u30FC\u30F3\u691C\u7D22"),
      onSimilarSearch && React.createElement("button", {
        onClick: function(){ onSimilarSearch(null); },
        title: "類似チャート検索（その日の最新サムネ）",
        style: {
          padding: "5px 10px", fontSize: 11, fontWeight: 600,
          background: "#FFF7ED", color: "#C2410C",
          border: "1px solid #FDBA74", borderRadius: 5, cursor: "pointer"
        }
      }, "\uD83D\uDD0D \u985E\u4F3C\u30C1\u30E3\u30FC\u30C8\u691C\u7D22"),
      React.createElement("button", {
        onClick: function() { setRefreshN(function(n) { return n + 1; }); },
        title: "サムネを再取得",
        style: {
          padding: "5px 8px", fontSize: 11, fontWeight: 600,
          background: "#f5f4f0", color: "#666", border: "1px solid #ddd",
          borderRadius: 5, cursor: "pointer"
        }
      }, "\uD83D\uDD04")
    ),
    
    !info.caTicker ? React.createElement("div", {
      style: { fontSize: 12, color: "#999", padding: "10px 4px", lineHeight: 1.6 }
    }, "この銘柄は分析ツールと未対応です。設定の「チャート分析ツール連携」で銘柄コードを追加してください。") :
    !cfg || !cfg.fbUrl ? React.createElement("div", {
      style: { fontSize: 12, color: "#999", padding: "10px 4px", lineHeight: 1.6 }
    }, "Firebase未設定のためサムネを取得できません。設定でFirebase URLを入力してください。") :
    state.loading ? React.createElement("div", {
      style: { fontSize: 12, color: "#999", padding: "10px 4px" }
    }, "\u2026\u8AAD\u307F\u8FBC\u307F\u4E2D") :
    state.err ? React.createElement("div", {
      style: { fontSize: 12, color: "#C0392B", padding: "10px 4px" }
    }, "\u53D6\u5F97\u30A8\u30E9\u30FC: " + (state.err.message || "")) :
    state.list.length === 0 ? React.createElement("div", {
      style: { fontSize: 12, color: "#999", padding: "10px 4px", lineHeight: 1.6 }
    },
      React.createElement("span", null, "\u307E\u3060\u30C1\u30E3\u30FC\u30C8\u5206\u6790\u30C4\u30FC\u30EB\u3067\u4F5C\u6210\u3057\u3066\u3044\u307E\u305B\u3093"),
      React.createElement("button", {
        onClick: openTop,
        style: {
          marginLeft: 8, padding: "4px 10px", fontSize: 11, fontWeight: 600,
          background: "#fff", color: "#6366F1", border: "1px solid #C7D2FE",
          borderRadius: 5, cursor: "pointer"
        }
      }, "\u3053\u306E\u65E5\u3067\u65B0\u898F\u4F5C\u6210 \u2192")
    ) :
    React.createElement("div", {
      style: { display: "grid", gridTemplateColumns: "1fr", gap: 12 }
    },
      state.list.map(function(m) {
        
        var draftId = (m._raw && (m._raw.draftId || m._raw.id)) || m.id;
        var _openThumb = function(ev) {
          try { ev && ev.preventDefault && ev.preventDefault(); } catch(_){}
          try { ev && ev.stopPropagation && ev.stopPropagation(); } catch(_){}
          try { console.log("[CA] thumb open code=" + info.code + " date=" + date + " draftId=" + draftId); } catch(_){}
          _caOpen(info.code, date, draftId);
        };
        return React.createElement("div", {
          key: m.id,
          onClick: _openThumb,
          role: "button",
          tabIndex: 0,
          style: {
            background: "#fff", borderRadius: 10, overflow: "hidden",
            border: "1px solid #e0ddd6", cursor: "pointer", transition: "border-color 0.15s",
            touchAction: "manipulation",
            WebkitTapHighlightColor: "rgba(99,102,241,0.15)"
          },
          onMouseEnter: function(e) { e.currentTarget.style.borderColor = "#6366F1"; },
          onMouseLeave: function(e) { e.currentTarget.style.borderColor = "#e0ddd6"; }
        },
          m.thumbUrl ? React.createElement(CaThumbImg, {
            url: m.thumbUrl,
            alt: m.name,
            style: { width: "100%", display: "block", background: "#f5f4f0", objectFit: "contain" },
            onError: function(e) { e.target.style.display = "none"; }
          }) : React.createElement("div", {
            style: { width: "100%", aspectRatio: "16/9", background: "#f5f4f0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#bbb" }
          }, "\u30B5\u30E0\u30CD\u306A\u3057"),
          React.createElement("div", {
            style: { padding: "8px 12px", fontSize: 12, fontWeight: 600, color: "#555", borderTop: "1px solid #f0eeea", display: "flex", alignItems: "center", gap: 8 }
          },
            React.createElement("span", {
              style: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
            }, m.name || "(名称なし)")
          )
        );
      })
    )
  );
}









function _elCollectAllSignals(data) {
  var results = [];
  var charts = data.charts || {};
  var trades = data.trades || {};
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c || !c.signals || !Array.isArray(c.signals)) return;
    var idx = ck.lastIndexOf("_");
    if (idx < 0) return;
    var stock = ck.slice(0, idx);
    var date = ck.slice(idx + 1);
    c.signals.forEach(function(s) {
      var item = null;
      if (s.itemId != null) {
        var dd = trades[date];
        if (dd && Array.isArray(dd.items)) {
          for (var i = 0; i < dd.items.length; i++) {
            
            if (String(dd.items[i].id) === String(s.itemId)) {
              item = dd.items[i];
              break;
            }
          }
        }
      }
      results.push({
        stock: stock,
        date: date,
        signal: s,
        chartImg: c.chartImg,
        item: item,
        stockTags: c.stockTags || []
      });
    });
  });
  return results;
}


function _elIsEntered(s, item) {
  return !!(item || s.entered === true);
}


// 合計額算入フラグ: signal.includeInTotal===false の記録だけを「合計額・データ分析」から除外する。
// undefined/null/未設定(旧記録)は算入=true として扱う（後方互換・既定は算入）。
// _elIsEntered(=実際にエントリーしたかE成立)とは別概念。一覧/カレンダー/検索の表示には影響させない。2026-06-18
// ===== 合計損益に算入する銘柄 2026-10-01（ユーザー決定）=====
// 「週間・月間（＋日別も・整合重視）の合計金額は、選んだ銘柄だけ足す」。件数・到達・勝率・分析母数は従来どおり全銘柄。
// 正本は custom.amtStocks（Firebase同期に載る通常データ）。**空配列＝全銘柄算入**＝絞り込み無し。
// ⚠️なぜモジュール変数に写すか: 金額の単一源 _elTotAccum(items, get) は **data を受け取らない**。
//   呼び出し元15か所の get に data を足して回ると、1か所でも漏らした瞬間そこだけ金額が素通りする
//   （仮シグナルで実際に「分析母数から金額を出すKPI」へ漏れた）。単一源で止めるのが確実。
// ⚠️書き込みは app-08 の App 本体（レンダー時・同期）。data は App 自身の state なので、
//   data が変わる＝App が必ず再描画される＝子が _elTotAccum を呼ぶ時点で常に最新。effect で書くと1描画ぶん古い値を使う。
// ⚠️未設定(null)は**全銘柄算入**へフォールバック＝配線漏れがあっても「金額が丸ごと消える」側には倒れない。
var _EL_AMT_STOCKS = null;
// ⚠️**この日より前の記録には効かせない** 2026-10-01b（ユーザー指定「8月以降のみにして」）。
//   初版は全期間に遡って効かせたので、過去の週間・月間・カレンダーの金額が一斉に変わっていた。
//   集計ルールの境界 _EL_RULE_SINCE(=2026-06-29・app-06) とは**別物**なので、専用の定数を持つ。
//   日付が分からない呼び出しも除外しない＝「金額が丸ごと消える」側には倒さない。
var _EL_AMT_SINCE = "2026-08-20";   // 2026-10-05 8/1→8/20（ユーザー指摘「8/20が基準」＝VAP値の新システム開始日 _VAP_SINCE と同じ。8/19以前は旧システム枠で従来どおり全銘柄算入）
// 2026-10-04 ユーザー指定「合計算入銘柄に日替わり銘柄も追加」。擬似銘柄 _EL_AMT_ROT を選ぶと、日替わり候補プール(custom.rotatingStocks)の銘柄をまとめて算入。
//   ただし『その日の指定銘柄だけ』は従来どおり _isDataOnly(_elInclTotalAmt) 側が判定する＝指定されていない日の候補は算入されない。
var _EL_AMT_ROT = "\uD83D\uDCC5\u65E5\u66FF\u308F\u308A";
var _EL_AMT_POOL = null;
// 記録帳の銘柄タブ表示中だけtrue（EntryLogViewBody が描画ごとに設定）＝その銘柄自身の損益は算入銘柄フィルタを掛けずに出す 2026-10-05（ユーザー指示「選定外銘柄でも想定損益などは表示」）。
//   ⚠️効くのは _elTotAccum の金額だけ。_elAmtStockOk/_elAmtRecOk（ホーム・カレンダー・日別の合計）は見ない＝キャッシュ(_snDailyPnlMap)を汚さない。App描画ごとの _elAmtStocksSet で必ずfalseへ戻る。
var _EL_AMT_BYPASS = false;
// 記録帳のVAP枠(8/20以降)を描画中だけtrue（EntryLogViewBody が描画ごとに設定）＝EPとの差チップ等の「α」をVAP表記にする 2026-10-05（ユーザー指示「VAP枠ではVAP表記に統一」）。
//   App描画ごとの _elAmtStocksSet でfalseへ戻る＝記録帳を出たら日別ページ等は従来表記。⚠️表記だけ。計算には使わない。
var _EL_UI_VAP = false;
function _elAW(s) { return (_EL_UI_VAP || (s && _vapOf(s) != null)) ? "VAP" : "α"; }   // sを渡せばその記録のVAP有無で判定（VAP値入力済み＝8/20以降の記録）
function _elBasisW() { return _EL_UI_VAP ? "VAP基準" : "採用α基準"; }
var _EL_AMT_DATA = null;
function _elAmtStocksSet(list, pool, data) { _EL_AMT_STOCKS = (Array.isArray(list) && list.length) ? list : null; _EL_AMT_POOL = Array.isArray(pool) ? pool : null; _EL_AMT_DATA = data || null; _EL_AMT_BYPASS = false; _EL_UI_VAP = false; }
function _elAmtStockOk(stock, date) {
  if (stock && _EL_AMT_DATA && _dsTrioMode(date)) return _dsInTotal(_EL_AMT_DATA, date, stock);   /* ＋スポット 2026-11-25 */   // 3銘柄の日(2026-11-11〜)＝その日の3銘柄だけ算入（算入銘柄設定より優先）
  if (!_EL_AMT_STOCKS || !stock) return true;
  if (!date || String(date) < _EL_AMT_SINCE) return true;   // 境界より前は従来どおり全銘柄算入
  if (_EL_AMT_STOCKS.indexOf(stock) >= 0) return true;
  return !!(_EL_AMT_POOL && _EL_AMT_POOL.indexOf(stock) >= 0 && _EL_AMT_STOCKS.indexOf(_EL_AMT_ROT) >= 0);
}
// rec版（r.stock / r.date を見る）。stockや日付が分からない呼び出しは true＝除外しない。
function _elAmtRecOk(r) { return !r || !r.stock || _elAmtStockOk(r.stock, r.date); }
// ===== VAP値（α値の後継）2026-10-04 ユーザー決定 =====
// 8/20以降の記録は「α値」ではなく「VAP値」（チャートの出来高価格帯から読んで手入力）。EP＝水準線値＋VAP値。基本/応用・浮き足加算・RN加算は無し。
// 保存＝signal.vapVal（新項目）。**同時に alphaVal=baseAlphaVal=vapVal も書く**＝下流の損益/EP計算(_epOwnAlpha＝alphaVal)は無改修でVAP基準になる（共通化）。
// 8/20より前の記録は従来のα基準のまま。8/20〜8/31のうち vapVal 未入力のものは「VAP未設定」＝記録帳の分析対象外（入れ直した記録から対象）。
var _VAP_SINCE = "2026-08-20";
function _vapPrevLbl() { var d = new Date(_VAP_SINCE + "T00:00:00"); d.setDate(d.getDate() - 1); return (d.getMonth() + 1) + "/" + d.getDate(); }   // VAP開始の前日のM/D表記（"8/19"）2026-10-18
function _vapWorld(date) { return !!date && String(date) >= _VAP_SINCE; }
function _vapOf(s) { return (s && s.vapVal != null && s.vapVal !== "" && !isNaN(Number(s.vapVal))) ? Number(s.vapVal) : null; }
// 記録帳の分析母数に入れてよいか: 8/20より前は対象外／8/20以降は vapVal 入力済みのみ
// VAP分析（追加円数表・感応度カーブ・シグナル別比較・損益最大の追加）の母数の絞り 2026-10-19（記録帳の切替・ユーザー要望）。
//   "all"＝全記録／"nz"＝VAP≠0円のみ／"z"＝VAP＝0円のみ。記録帳(EntryLogViewBody)が描画のたびに立てる＝_EL_UI_VAP と同じ流儀。金額の合計には効かない（分析の母数だけ）。
var _VAP_FIL = "all";
function _vapPoolOk(s) { var v = _vapOf(s); return v != null && (_VAP_FIL === "nz" ? v !== 0 : (_VAP_FIL === "z" ? v === 0 : true)); }
// ===== VAP補正 2026-10-19（ユーザー決定「VAP値−1円がベストなので既存記録に反映」）=====
// signal.vapVal＝チャートから読んだVAP値（そのまま残す・分析の起点）／signal.vapAdj＝当てた補正（円・例−1）／alphaVal=baseAlphaVal＝読み値＋補正＝採用VAP（EP・損益はこれで計算）。
// signal.vapAdjBatch＝一括反映で付けた補正（元に戻すの対象）。設定 data.custom.vapAdj＝全体の補正値（新規フォームの初期値）。
// 一括反映の対象＝8/20以降・VAP入力済み・実エントリー以外（実際に約定した記録は当時のEPのまま）。手で補正を付けた記録（vapAdjBatchなし）は触らない。
function _vapAdjOf(s) { return (s && s.vapAdj != null && s.vapAdj !== "" && !isNaN(Number(s.vapAdj))) ? Number(s.vapAdj) : 0; }
var _VAP_ADJ_DEF = -1;   // 設定が未設定のときの既定補正 2026-10-20（ユーザー指示「補正のデフォは−1円」）。「元に戻す」は明示的に0を書くので既定には戻らない
function _vapAdjSetting(data) { var v = data && data.custom && data.custom.vapAdj; return (v != null && v !== "" && !isNaN(Number(v))) ? Number(v) : _VAP_ADJ_DEF; }
// 補正の例外 2026-10-20（ユーザー指示）: シグナル「底つきライン」で ①底抜けが大RN（特大RN含む）かつ 読んだVAP値＝0円 なら、マイナス補正は当てない（0円にする）。プラス補正はそのまま。
//   pairs＝[[シグナル名, 底抜け(b)]…]（記録＝tagsとsigDetail[tag].b／フォーム・EPナビ＝選択中のシグナルと③底抜け）。
var _VAP_ADJ_EX_SIG = "底つきライン";   // 2026-10-21 以降は判定に使わない（全シグナルが対象）。表示・履歴のため名前だけ残す
function _vapBigRn(b) { var s = String(b || ""); return s.indexOf("RN") >= 0 && s.indexOf("大") >= 0; }   // 大RN・特大RN（中RNは対象外）
// ⚠️2026-10-26 以降、判定には使わない（旧条件＝①基準ラインが大RN）。既存記録の付け直し（移行 _migVapAdjExLv）で「旧条件で外れていた記録」を見つけるためだけに残す。
function _vapAdjExempt(pairs, vapRead) {
  if (vapRead == null || vapRead === "" || Number(vapRead) !== 0) return false;
  // 2026-10-21 ユーザー指示「底つきラインだけはやめて全部に」＝シグナル名の絞りを撤去。どれかのシグナルの底抜け(b)が大RN（特大RN含む）なら対象。
  return (pairs || []).some(function(p) { return _vapBigRn(p[1]); });
}
// 補正の例外 2026-10-26（ユーザー決定・旧条件を置き換え）: **水準線値が大RN（100円単位ちょうど・1000円単位も含む）かつ読んだVAP値＝0円**ならマイナス補正なし。
//   詳細①（基準ライン）の選択・シグナル名は見ない。水準線値が未入力なら対象外。
function _vapLvBigRn(lv) {
  if (lv == null || lv === "") return false;
  var n = Number(lv);
  if (!isFinite(n) || n <= 0) return false;
  return Math.round(n * 100) % 5000 === 0;   // 2026-11-20v 中RN（50円単位）も大RNと同じく対象（ユーザー指示）＝50円単位ちょうど（小数の誤差を避けて銭単位で判定）
}
function _vapAdjExemptLv(lv, vapRead) {
  if (vapRead == null || vapRead === "" || Number(vapRead) !== 0) return false;
  return _vapLvBigRn(lv);
}
function _vapAdjExemptSig(s) {
  if (!s) return false;
  return _vapAdjExemptLv(s.levelPrice, _vapOf(s));
}
// 旧条件（①基準ラインが大RN×VAP0円）で外れていたか＝移行専用。
function _vapAdjExemptOldSig(s) {
  if (!s) return false;
  var tg = (Array.isArray(s.tags) && s.tags.length) ? s.tags : (s.tag ? [s.tag] : []);
  return _vapAdjExempt(tg.map(function(x) { return [x, _elSigDetailSec(s, x).b]; }), _vapOf(s));
}
// ===== RN補正 2026-11-12（ユーザー要望「最終的なEPが中RN・大RNになる場合に何円補正すればよいか」・仕様は選択肢で決定）=====
// 区分＝EPの株価が ちょうど …50円（中RN）／…00円（大RN）／…000円（特大RN）。判定のEP＝水準線＋採用VAP（読み値＋VAP補正）＝RN補正を足す前。
// 保存: signal.rnAdj＝その記録に足したRN補正（円）。採用VAP（alphaVal/baseAlphaVal）＝読み値＋VAP補正＋RN補正。設定 data.custom.rnAdj＝{mid, big, top}（新規の記録フォームが自動で足す・EPナビに表示）。
// 分析はRN補正を外したEP（_rnPreAlpha）を起点に −5〜+5円 を試す＝二重に足さない。
var _RN_ADJ_TIERS = [["mid", "中RN", "…50円"], ["big", "大RN", "…00円"], ["top", "特大RN", "…000円"]];
var _RN_ADJ_KMIN = -5, _RN_ADJ_KMAX = 5;
function _rnTierOfPrice(p) {
  if (p == null || p === "") return null;
  var n = Number(p); if (!isFinite(n) || n <= 0) return null;
  var c = Math.round(n * 100);
  if (c % 100000 === 0) return "top";
  if (c % 10000 === 0) return "big";
  if (c % 5000 === 0) return "mid";
  return null;
}
function _rnTierLabel(t) { for (var i = 0; i < _RN_ADJ_TIERS.length; i++) if (_RN_ADJ_TIERS[i][0] === t) return _RN_ADJ_TIERS[i][1]; return ""; }
function _rnAdjOf(s) { return (s && s.rnAdj != null && s.rnAdj !== "" && !isNaN(Number(s.rnAdj))) ? Number(s.rnAdj) : 0; }
function _rnAdjSetting(data, tier) { var m = data && data.custom && data.custom.rnAdj, v = m ? m[tier] : null; return (v != null && v !== "" && !isNaN(Number(v))) ? Number(v) : 0; }
function _rnAdjFmt(k) { return k === 0 ? "±0" : (k > 0 ? "+" : "") + k + "円"; }
function _rnPreAlpha(s) { var a = _epOwnAlpha(s); return (a == null || isNaN(a)) ? null : a - _rnAdjOf(s); }
function _rnTierOfRec(s) {
  if (!s || s.levelPrice == null || s.levelPrice === "") return null;
  var a = _rnPreAlpha(s); if (a == null) return null;
  return _rnTierOfPrice(Number(s.levelPrice) + a);
}
// 補正 −5〜+5円 の各行を再判定（_vapRowsOf と同じ作り・★＝想定損益が確定した件数10件以上の行のうち合計最大・同点は0に近い方）。
function _rnRowsOf(pool, aiOf) {
  var rows = [], best = null, ref = null;
  for (var k = _RN_ADJ_KMIN; k <= _RN_ADJ_KMAX; k++) {
    (function(kk) { rows.push({ k: kk, e: _elH2EvalByFn(pool, aiOf, function(r) { return _rnPreAlpha(r.signal) + kk; }, false) }); })(k);
  }
  rows.forEach(function(x) {
    if (x.e.h2Sum == null) return;
    var _better = function(o) { return o == null || x.e.h2Sum > o.e.h2Sum || (x.e.h2Sum === o.e.h2Sum && Math.abs(x.k) < Math.abs(o.k)); };
    if (x.e.h2Cnt >= 10 && _better(best)) best = x;
    if (_better(ref)) ref = x;
  });
  return { rows: rows, best: best, ref: ref };
}
function _vapAdjEff(adj, exempt) { return (exempt && adj < 0) ? 0 : adj; }   // 例外ならマイナス補正だけ0に
function _vapAdjTargets(data) {
  var out = { tgt: [], entered: 0, manual: 0, batched: 0 };
  _elCollectAllSignals(data).forEach(function(r) {
    var s = r && r.signal;
    if (!s || !_vapWorld(r.date) || _vapOf(s) == null) return;
    if (_snCloseEp(s)) return;   // 確定浮き足残りは補正なし 2026-11-25
    if (s.vapAdjBatch === true) out.batched++;
    if (_elIsEntered(s, _elItemOfSig(data, r.date, s))) { out.entered++; return; }
    if (_vapAdjOf(s) !== 0 && s.vapAdjBatch !== true) { out.manual++; return; }
    out.tgt.push(r);
  });
  return out;
}
// 反映前後の想定損益（（）外main）の合計。合計表の除外（算入外・時間かぶり等）までは掛けない＝対象記録そのものの差。
function _vapAdjPreview(data, adj) {
  var T = _vapAdjTargets(data), now = 0, aft = 0, nowN = 0, aftN = 0, chg = 0;
  T.tgt.forEach(function(r) {
    var s = r.signal, c = data.charts && data.charts[r.stock + "_" + r.date], cut = (c && c.cutLine != null) ? Number(c.cutLine) : 15;
    var a0 = _epOwnAlpha(s), a1 = _vapOf(s) + _vapAdjEff(adj, _vapAdjExemptSig(s)) + _rnAdjOf(s);
    if (a0 !== a1) chg++;
    var p0 = _elHoldFinalParts(s, a0, cut), p1 = _elHoldFinalParts(s, a1, cut);
    if (p0 && p0.main != null) { now += p0.main; nowN++; }
    if (p1 && p1.main != null) { aft += p1.main; aftN++; }
  });
  return { n: T.tgt.length, chg: chg, entered: T.entered, manual: T.manual, batched: T.batched, now: now, aft: aft, nowN: nowN, aftN: aftN };
}
// 一括反映（adj）／元に戻す（undo=true＝vapAdjBatchの記録の補正を外す）。custom.vapAdj も揃える（戻す＝0）。
function _vapAdjApply(prev, adj, undo) {
  var keys = {};
  if (!undo) _vapAdjTargets(prev).tgt.forEach(function(r) { keys[r.stock + "_" + r.date + "|" + (r.signal.id || "")] = 1; });
  var charts = Object.assign({}, prev.charts || {});
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c || !Array.isArray(c.signals)) return;
    var chg = false;
    var sigs = c.signals.map(function(s) {
      if (!s) return s;
      var v = _vapOf(s);
      if (undo) {
        if (s.vapAdjBatch !== true || v == null) return s;
        chg = true;
        return Object.assign({}, s, { vapAdj: null, vapAdjBatch: null, alphaVal: v + _rnAdjOf(s), baseAlphaVal: v + _rnAdjOf(s) });
      }
      if (!keys[ck + "|" + (s.id || "")] || v == null) return s;
      chg = true;
      var ea = _vapAdjEff(adj, _vapAdjExemptSig(s));   // 水準線値が大RN×VAP0円はマイナス補正なし（2026-10-26）
      return Object.assign({}, s, { vapAdj: ea !== 0 ? ea : null, vapAdjBatch: ea !== 0 ? true : null, alphaVal: v + ea + _rnAdjOf(s), baseAlphaVal: v + ea + _rnAdjOf(s) });
    });
    if (chg) charts[ck] = Object.assign({}, c, { signals: sigs });
  });
  return Object.assign({}, prev, { charts: charts, custom: Object.assign({}, prev.custom || {}, { vapAdj: undo ? 0 : adj }) });
}
// 確認ダイアログ（アプリ内ダイアログ _snConfirm を優先＝iPadのホーム画面起動でも出る）
function _vapAdjAsk(msg, fn) { var p = (typeof window._snConfirm === "function") ? window._snConfirm(msg) : Promise.resolve(window.confirm(msg)); p.then(function(ok) { if (ok) fn(); }); }
// 一括反映パネル（設定・記録帳のVAP分析で共用）。props: data, save, suggest（★の追加円数・任意）
function _VapAdjPanel(props) {
  var data = props.data, save = props.save;
  var _u = useState(props.suggest != null ? props.suggest : _vapAdjSetting(data)), adj = _u[0], setAdj = _u[1];
  var _o = useState(false), open = _o[0], setOpen = _o[1];
  var cur = _vapAdjSetting(data);
  var pv = open ? _vapAdjPreview(data, adj) : null;
  var _fmt = function(v) { return (v > 0 ? "+" : "") + v + "円"; };
  var _btnS = function(bg, bd, col) { return { padding: "4px 12px", fontSize: 11, fontWeight: 800, borderRadius: 6, cursor: "pointer", border: "1px solid " + bd, background: bg, color: col }; };
  return React.createElement("div", { style: { border: "1px solid #FDE68A", background: "#FFFBEB", borderRadius: 8, padding: "8px 11px", margin: "6px 0 10px", fontSize: 11, color: "#78350F" } },
    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
      React.createElement("span", { style: { fontWeight: 800 } }, "🔧 VAP補正"),
      React.createElement("span", null, "今の設定 " + _fmt(cur)),
      React.createElement("button", { type: "button", onClick: function() { setOpen(!open); }, style: _btnS("#fff", "#FCD34D", "#92400E") }, open ? "閉じる" : "既存記録に反映…"),
      props.suggest != null ? React.createElement("span", { style: { fontSize: 10, color: "#A16207" } }, "★ " + _fmt(props.suggest) + "（読み値からの追加円数）") : null),
    open ? React.createElement("div", { style: { marginTop: 8, display: "flex", flexDirection: "column", gap: 6 } },
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
        React.createElement("span", { style: { fontWeight: 700 } }, "補正値"),
        React.createElement("button", { type: "button", onClick: function() { setAdj(adj - 1); }, style: _btnS("#fff", "#FCD34D", "#92400E") }, "−"),
        React.createElement("b", { style: { fontSize: 13, minWidth: 40, textAlign: "center" } }, _fmt(adj)),
        React.createElement("button", { type: "button", onClick: function() { setAdj(adj + 1); }, style: _btnS("#fff", "#FCD34D", "#92400E") }, "＋")),
      React.createElement("div", { style: { lineHeight: 1.6 } },
        "対象 " + pv.n + "件（うち採用VAPが変わる " + pv.chg + "件）・実エントリー " + pv.entered + "件は対象外" + (pv.manual ? "・手で補正した " + pv.manual + "件も対象外" : ""),
        React.createElement("br"),
        "対象の想定損益合計： ", React.createElement("b", { style: { color: _elPnlColor(pv.now) } }, _elPnlFmt(pv.now)), "（" + pv.nowN + "件）→ ",
        React.createElement("b", { style: { color: _elPnlColor(pv.aft) } }, _elPnlFmt(pv.aft)), "（" + pv.aftN + "件）",
        React.createElement("b", { style: { marginLeft: 6, color: _elPnlColor(pv.aft - pv.now) } }, "差 " + _elPnlFmt(pv.aft - pv.now))),
      React.createElement("div", { style: { fontSize: 10, color: "#A16207" } }, "読んだVAP値は残し、採用VAP（EP）＝読み値＋補正にします。設定の補正値も " + _fmt(adj) + " にして、新規記録の初期値にします。合計表の除外（時間かぶり等）前の差です。"),
      React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
        React.createElement("button", { type: "button", disabled: !pv.n, onClick: function() {
          _vapAdjAsk(pv.n + "件の記録に VAP補正 " + _fmt(adj) + " を反映します。よろしいですか？（「反映を元に戻す」で戻せます）", function() {
            save(function(prev) { return _vapAdjApply(prev, adj, false); }); setOpen(false); });
        }, style: _btnS("#F59E0B", "#D97706", "#fff") }, "既存記録に反映（" + pv.n + "件）"),
        pv.batched ? React.createElement("button", { type: "button", onClick: function() {
          _vapAdjAsk("一括反映した " + pv.batched + "件の補正を外し、採用VAP＝読み値に戻します。設定の補正値も0円にします。よろしいですか？", function() {
            save(function(prev) { return _vapAdjApply(prev, 0, true); }); setOpen(false); });
        }, style: _btnS("#fff", "#D97706", "#B45309") }, "反映を元に戻す（" + pv.batched + "件）") : null)) : null);
}
function _vapAnalysisOk(r) { return !!(r && r.signal && _vapWorld(r.date) && _vapOf(r.signal) != null); }
function _elAmtSinceLbl() { return (+_EL_AMT_SINCE.slice(0, 4)) + "年" + (+_EL_AMT_SINCE.slice(5, 7)) + "月" + (+_EL_AMT_SINCE.slice(8, 10)) + "日"; }
// 算入銘柄の選択UI 2026-10-01。設定と各合計欄で同じ部品を使い回す（＝どこから変えても同じ正本 custom.amtStocks を書く）。
// 閉じている間は「算入: フジクラ・SBG ✎」の1行だけ＝合計欄に置いても邪魔にならない。押すと銘柄チップが開く。
function _elAmtStockPicker(props) {
  var data = props.data, save = props.save, compact = !!props.compact;
  var custom = (data && data.custom) || {};
  var all = ((custom.stocks && custom.stocks.length) ? custom.stocks : _DEF_STOCKS_FROZEN).concat([_EL_AMT_ROT]);
  var sel = Array.isArray(custom.amtStocks) ? custom.amtStocks : [];
  var _u = useState(false), open = _u[0], setOpen = _u[1];
  var _lbl = sel.length ? sel.join("・") : "全銘柄";
  // 2026-11-11e 日付つき（日別ページの合計欄）で選定銘柄の日（11/11〜）＝実際に算入されるのはその日の選定銘柄（EPナビ）。見出しもそれを出す（ここでは変えない）。
  if (props.date && _dsTrioMode(props.date)) {
    var _pk = _dailyStockList(data, props.date);
    return React.createElement("div", { style: { margin: compact ? "2px 0" : "6px 0" } },
      React.createElement("span", { title: "合計損益に算入するのはその日の選定銘柄です（EPナビの▽で変更）", style: { display: "inline-block", fontSize: compact ? 10 : 11, fontWeight: 700, color: "#1E3A8A", background: "#DBEAFE",
        border: "1px solid #93C5FD", borderRadius: 5, padding: "2px 8px", whiteSpace: "nowrap" } }, "算入: " + (_pk.length ? _pk.map(_stkLbl).join("・") : "なし") + (function() { var _sp = _spotList(data, props.date); return _sp.length ? "　◇スポット: " + _sp.map(_stkLbl).join("・") : ""; })()));   // スポット銘柄も算入 2026-11-25
  }
  var _toggle = function(st) {
    save(function(prev) {
      var _c = Object.assign({}, prev.custom || {});
      var cur = Array.isArray(_c.amtStocks) ? _c.amtStocks.slice() : [];
      var i = cur.indexOf(st);
      if (i >= 0) cur.splice(i, 1); else cur.push(st);
      _c.amtStocks = cur;
      return Object.assign({}, prev, { custom: _c });
    });
  };
  return React.createElement("div", { style: { margin: compact ? "2px 0" : "6px 0" } },
    React.createElement("button", {
      onClick: function() { setOpen(function(v) { return !v; }); },
      title: "合計損益に算入する銘柄を選びます（件数・到達・勝率と分析は全銘柄のまま／" + _elAmtSinceLbl() + "以降の記録にだけ効きます）",
      style: { fontSize: compact ? 10 : 11, fontWeight: 700, color: "#0369A1", background: "#F0F9FF",
        border: "1px solid #BAE6FD", borderRadius: 5, padding: "2px 8px", cursor: "pointer", whiteSpace: "nowrap" }
    }, "算入: " + _lbl + " ✎"),
    open ? React.createElement("div", { style: { marginTop: 4, padding: "6px 8px", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 6 } },
      React.createElement("div", { style: { fontSize: 10, color: "#64748B", fontWeight: 600, marginBottom: 5, lineHeight: 1.5 } },
        "合計金額に足す銘柄を選びます。件数・到達・勝率・分析の母数は全銘柄のままです。1つも選ばなければ全銘柄を算入します。" +
        "（" + _elAmtSinceLbl() + "以降の記録にだけ効きます。それより前は従来どおり全銘柄。2026年11月11日以降はその日の選定銘柄（EPナビ）が算入され、この設定は使いません）"),
      React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } },
        all.map(function(st) {
          var on = sel.indexOf(st) >= 0;
          return React.createElement("button", { key: st, onClick: function() { _toggle(st); },
            style: { fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 6, cursor: "pointer",
              border: on ? "1.5px solid #0EA5E9" : "1px solid #ddd", background: on ? "#E0F2FE" : "#fff", color: on ? "#0369A1" : "#666" } }, _stkLbl(st));
        }))) : null);
}
function _elInclTotal(s) { return !s || (s.includeInTotal !== false && s.passThrough !== true); }   // スルー(passThrough=true)は算入チェックに関わらず常に不算入 2026-07-06
// recs配列([{signal,...}])から算入対象だけを残すヘルパー（分析/合計用。表示用には使わない）。
function _elFilterIncl(recs) { return (recs || []).filter(function(r) { return _elInclTotal(r && r.signal); }); }
// ===== ②データのみ除外（本日の取引銘柄システム 2026-07-22e）=====
// 候補プール(custom.rotatingStocks)の銘柄で、その日の「本日の取引銘柄」(data.dailyStock[date])に指定されていない記録は「データのみ」＝グランド/銘柄横断の合計から除外する（分析母数_elInclTotalには残す＝α値等の分析にはそのまま使う）。
// 自動判定＝候補プールの銘柄で「その日の指定銘柄でない」記録はデータのみ（合計除外）。指定日は指定銘柄以外の候補が、未指定日は候補すべてがデータのみ（2026-07-23 ユーザー選択B＝候補は常にデータのみ・旧2026-07-22iの未指定日カーブアウトを撤回）。残る不変条件は『候補プール空なら現行と一致』のみ（未指定日一致は撤回）。
// 手動オーバーライド signal.totalOverride: "in"=常に算入 / "out"=常に除外 / "auto"(既定・null/undefined含む)=上の自動判定。手動はレコード別に自動を上書きする。
function _isDataOnly(data, r) {
  if (!r || !r.signal) return false;
  var ov = r.signal.totalOverride;
  if (ov === "in") return false;   // 手動「入れる」（旧②セレクタ・レガシー）＝データのみ扱いにしない
  if (ov === "out") return true;   // 手動「外す」（旧②セレクタ・レガシー）＝常にデータのみ
  // 2026-07-22f 合計算入チェックの2軸化に伴う整合: signal.includeInTotal が明示設定済み（true/false）ならチェックが制御＝自動判定は上書きしない。
  // ＝候補でも「合計算入ON」にチェックすれば合計に入り（return false）、「OFF」なら_elInclTotalが別途除外。未設定(null)の旧記録だけ下の動的自動判定にフォールバック（遡及・後方互換）。
  if (r.signal.includeInTotal != null) return false;
  if (!r.stock || !_dsPoolHas(data, r.date, r.stock)) return false;   // 3銘柄の日(2026-11-11〜)は全銘柄が候補／それ以前は候補プール外（固定銘柄）＝従来通り
  return !(_dsTrioMode(r.date) ? _dsInTotal(data, r.date, r.stock) : _dailyStockHas(data, r.date, r.stock));   // ＋スポット 2026-11-25   // その日の指定銘柄（複数可 2026-08-06・_dailyStockHasで正規化）でない候補＝データのみ。未指定日は候補すべてがデータのみ＝合計除外（2026-07-23 ユーザー選択B＝旧2026-07-22iの未指定日カーブアウトを撤回・指定銘柄のみ算入）
}
// 合計額算入（金額版）: 従来の_elInclTotal（スルー/手動不算入）に加え、②データのみ（候補で未指定）も合計から外す。
// グランド/銘柄横断の合計を出す消費側だけで使う（銘柄別の自タブ・分析母数は_elInclTotalのまま）。dataとr（.stock/.date/.signalを持つ記録）を渡す。
// VAP未設定（8/20以降のv2記録でVAP値が未入力）＝金額・分析に入れない（記録帳 `_v2recsAll`・ホーム/カレンダー `_snDailyPnlMap` と同じ規約）。
//   2026-10-08 ユーザー指摘「エントリー記録表とカレンダーで合計額が違う」: 日別ページ側がこの除外を持たず、VAP未設定の記録（例: 浮き足〇の旧記録）の金額を合計に入れていた。
//   日別ページの合計も同じ規約へ揃える。行は消さずに「VAP未設定」バッジ(_elVapUnsetBadge)で理由を出す。
function _elVapUnsetSig(s) { return !!(s && _epIsV2(s) && _vapOf(s) == null); }
function _elVapUnsetRec(r) { return !!(r && r.date && r.signal && _vapWorld(r.date) && _elVapUnsetSig(r.signal)); }
function _elVapUnsetBadge() {
  return React.createElement("span", { title: "8/20以降の記録でVAP値が未入力のため、合計・分析に入れていません（VAP値を入力すると算入されます）",
    style: { display: "inline-block", fontSize: 9, fontWeight: 800, color: "#B45309", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 3, padding: "0 4px",
      whiteSpace: "nowrap", lineHeight: 1.5, verticalAlign: "middle" } }, "VAP未設定");
}
function _elInclTotalAmt(data, r) { return _elInclTotal(r && r.signal) && !_isDataOnly(data, r) && !_elVapUnsetRec(r); }
// ===== データ算入フラグ（計算算入と分離 2026-07-22f）=====
// signal.includeInData===false の記録を「分析母数（α値/OS値/推奨α/勝率/頻度・株価帯別等）」から除外する。合計損益（計算算入）は _elInclTotal が別に制御。
// 未設定（旧記録・includeInData==null）は includeInTotal に追従＝移行不要（既存で「計算・データ算入」チェックを外していた記録→分析からも外れる／付けていた記録→分析にも入る、を自動再現）。
// スルー(passThrough)は従来通り分析からも常に除外。要審議は分析に算入（_elInclTotalと同じ扱い）。
function _elInclData(s) {
  if (!s) return true;
  if (s.passThrough === true) return false;
  return (s.includeInData != null) ? (s.includeInData !== false) : (s.includeInTotal !== false);
}
// recs配列から分析算入(_elInclData)対象だけを残すヘルパー（分析用。表示/合計用には使わない）。
function _elFilterData(recs) { return (recs || []).filter(function(r) { return _elInclData(r && r.signal); }); }
// 応用α（旧・追加α〇×未選択の3状態は廃止 2026-07-13）: 記録は「応用あり(specialUsed===true)」か「通常(それ以外＝旧×+未選択を統合)」の2状態。判定は _elSpecialUsed(上部)。
// ===== 浮き足加算α値（第3のα要素 2026-07-03。対象シグナル＝既定で底抜け水準線OS／底抜けラインOS・_elUkiSignalNames 2026-07-07）=====
// signal.ukiUsed(true=〇/false=×/null・undefined=対象外)・signal.ukiVal(前足浮き値の生値・円)。実効加算＝floor(ukiVal×ukiPct/100)・小数切捨て（ukiPct=採用加算率%・既定50＝旧半額 2026-07-12d）。
// 合計採用α(signal.alphaVal)＝基本α＋浮き足加算＋追加α（保存時に畳み込み済み＝下流の損益/EP計算は無改修で正）。
// 旧方式「追加α〇＋根拠=底抜け前足浮き＋数値(addAlphaReasonVal)」はmigrateData(_migUkiAlpha・app-01)で本フィールドへ自動移行済み。
// 母数の扱い: 推奨基本αからは追加α〇と同様に除外(_elBaseAlphaPick)・推奨追加αからも除外(_elHasNumReason=浮き足判定に載せ替え・app-06)。
// ===== 浮き足加算の入力欄を新規記録から引退 2026-08-17c（ユーザー決定）=====
// 浮き足の役割は「応用α＋根拠」へ統合したので、新しく浮き足〇の記録は作らない。
// ⚠️**読み取り・表示・分析は一切変えていない**＝過去の浮き足〇記録は今までどおり:
//    「浮き基本/浮き応用」ラベル・α内訳・記録帳の浮き足ブロック(_elUkiPctSweep/_elUkiValSweep)・
//    基本α母数からの除外(_elIsBaseAlphaPoolRec)が全部そのまま効く。数字は1つも動かない。
// ⚠️**既に浮き足〇の記録を編集するときは欄を出す**。隠すと保存時に ukiUsed/ukiVal が黙って落ちて、
//    そのαがなぜその値だったのかが消える（採用α alphaVal は保存済みなので損益は壊れないが内訳が失われる）。
// 戻すときは _UKI_INPUT_RETIRED を false にするだけ（app-05 の _showUki / app-04 の showUki が両方これを見ている）。
var _UKI_INPUT_RETIRED = true;
function _elUkiInputVisible(hasUki) { return !_UKI_INPUT_RETIRED || !!hasUki; }
function _elUkiYes(s) { return !!s && s.ukiUsed === true; }
function _elUkiVal(s) { if (!s || s.ukiVal == null || s.ukiVal === "" || isNaN(Number(s.ukiVal))) return null; return Number(s.ukiVal); }
function _elUkiAdd(s) { if (!_elUkiYes(s)) return 0; var v = _elUkiVal(s); if (v == null || v <= 0) return 0; var pct = (s && s.ukiPct != null && !isNaN(Number(s.ukiPct))) ? Number(s.ukiPct) : 50; return Math.floor(v * pct / 100); }   // 実効加算＝floor(浮き値×加算率/100)。ukiPct=使った加算率(%)・既定50=半額（旧記録はukiPct無し→50%で従来と一致）2026-07-12
function _elUkiSpecialUsed(s) { return !!(s && s.ukiSpecial === true); }   // 浮き足応用フラグ（大きめ%・根拠つき）2026-07-14g。false/未設定＝浮き足基本。基本α/応用αの specialUsed と対の概念。※α計算切替（浮き足○＝浮き足%のみ）と移行は第2弾
// RN加算の判定/成分（第5のα要素 07-08h・signal.rnUsed/rnVal）。浮き足(_elUkiYes/_elUkiAdd)と対になる分析用ヘルパー 2026-07-12: 推奨基本αの母数除外・RN分析ボード・反実仮想(採用α−RN)で使用。
function _elRnYes(s) { return !!s && s.rnUsed === true; }
function _elRnAdd(s) { if (!_elRnYes(s)) return 0; var v = Number(s.rnVal); return (isNaN(v) || v <= 0) ? 0 : v; }
// ===== RN加算自動判定 2026-07-20b（記録フォーム/EPナビの自動セット・シミュの動的再判定・候補一覧が共通で使う単一源）=====
// 予定EP（水準線 ＋ RN加算“前”のα＝基底α＋浮き足加算）の下二桁がキリ番の手前バンドに入っていれば、そのキリ番ちょうどに乗せる加算額を返す。
// ⚠️判定は必ずRN加算“前”のEPに対して行う: 予定EP＝水準線＋採用α で採用αにRNが含まれるため、RN込みEPで判定すると循環する。
// バンド＝（50−T中）〜49→…50【中RN】／（100−T大）〜99→…00【大RN・100/1000台】。既定T=9＝41-49／91-99で、40・90は含めない（距離10はバンド内で最も高い授業料なのに得るものは同じ「RNちょうど」1個。
//   しかも…40/…90はそれ自体10円刻みのキリ番＝費用対効果が最悪。ユーザー決定 2026-07-20）。③RN距離別データを見て後から調整できるよう定数で外出し。
// 2026-08-17e 閾値Tを設定で変えられるように（ユーザー要望「RNに何円近いところから適用すべきか」）。
// 旧＝`[{41-49→50},{91-99→100}]` のハードコード＝距離9固定で、🎚閾値スイープの★が別のTを指しても**運用に反映する手段が無かった**。
// T＝RN加算“前”EPの下二桁から直近のキリ番（…50/…00）までの距離の上限。**T=9 で従来と完全に一致**（41-49／91-99）。T=0＝RN加算を使わない。
// 2026-09-02: Tは中RN(…50)／大RN(…00)で別々になった（下の _elRnTMid/_elRnTBig）。中9・大9が既定＝分ける前と同じ判定。
// 正本＝`custom.rnThreshold`。前提損切り値(_elAnaCutCur・app-06)と同じ作法でモジュール変数へ同期する＝同期は _elAlphaInfo 内（全画面のaiOf構築が必ず通る単一地点）。
// ⚠️Tを変えると**過去記録の判定結果も変わる**（候補一覧・閾値ボードの「該当」列）。保存済みの rnVal 自体は書き換わらない＝実績の損益は動かない。
var _EL_RN_T_DEF = 9;
// ===== 中RN（…50）／大RN（…00）の種別 2026-09-02（ユーザー要望「50台は中RN加算、100・1000台は大RN加算に分けたい」）=====
// 種別キーは _elRnTierAt の戻り値と同じ "50"＝中RN（下二桁1〜49・…50へ寄せる）／"00"＝大RN（下二桁51〜99・…100へ寄せる）。
// 1000台（…000）は下二桁が00なので大RNに含まれる＝2段階（ユーザー決定 2026-09-02）。
// 種別は保存しない＝RN加算“前”EPの下二桁から都度導出（ユーザー決定）。よって migrateData の移行処理は不要で、過去記録も自動で中／大に分類される。
// 保存済みの rnVal（加算額）は一切書き換えない＝過去の損益は動かない。水準線未入力の記録は種別不明(null)。
var _EL_RN_KINDS = {
  "50": { key: "50", label: "中RN", short: "中", target: "…50", color: "#0F766E", bg: "#F0FDFA", bd: "#99F6E4" },
  "00": { key: "00", label: "大RN", short: "大", target: "…00", color: "#9A3412", bg: "#FFF7ED", bd: "#FDBA74" }
};
function _elRnKindInfo(tier) { return (tier && _EL_RN_KINDS[tier]) || null; }
function _elRnKindLabel(tier) { var k = _elRnKindInfo(tier); return k ? k.label : null; }
// 閾値Tは中／大で別々に持つ 2026-09-02。正本＝`custom.rnThresholdMid` / `custom.rnThresholdBig`。
// 未設定のときは旧の単一設定 `custom.rnThreshold` を両方が引き継ぐ（ユーザー決定）＝旧値をT以外にいじっていても挙動が変わらない。
// 旧値も無ければ _EL_RN_T_DEF(9)＝中9・大9＝分ける前と完全に同じ判定結果。
var _elRnTMidCur = _EL_RN_T_DEF;
var _elRnTBigCur = _EL_RN_T_DEF;
function _elRnTVal(v, fb) { var n = Number(v); return (v != null && v !== "" && isFinite(n) && n >= 0 && n <= 49) ? Math.round(n) : fb; }
function _elRnTLegacy(data) { return _elRnTVal(data && data.custom ? data.custom.rnThreshold : null, _EL_RN_T_DEF); }
function _elRnTMid(data) { return _elRnTVal(data && data.custom ? data.custom.rnThresholdMid : null, _elRnTLegacy(data)); }
function _elRnTBig(data) { return _elRnTVal(data && data.custom ? data.custom.rnThresholdBig : null, _elRnTLegacy(data)); }
function _elRnTOf(data, tier) { return (tier === "00") ? _elRnTBig(data) : _elRnTMid(data); }
function _elRnTCurOf(tier) { return (tier === "00") ? _elRnTBigCur : _elRnTMidCur; }
// 中と大の担当範囲は重ならない（下二桁1〜49は必ず中、51〜99は必ず大）＝大RNが近い…50を飛び越えることはない（ユーザー決定）。よってTは各0〜49。
function _elRnBandsAt(Tmid, Tbig) {
  var tm = (Tmid == null) ? _elRnTMidCur : Number(Tmid), tb = (Tbig == null) ? _elRnTBigCur : Number(Tbig), out = [];
  if (tm > 0) out.push({ from: 50 - tm, to: 49, target: 50, tier: "50" });
  if (tb > 0) out.push({ from: 100 - tb, to: 99, target: 100, tier: "00" });
  return out;
}
// 予定EP価格 → 加算額。null＝判定不可（価格が数値でない＝水準線未入力など）／0＝対象外（自動×）／>0＝RN加算額。
function _elRnAutoAt(epPre, Tmid, Tbig) {   // T省略＝現在の設定値(_elRnTMidCur/_elRnTBigCur)
  if (epPre == null || epPre === "" || isNaN(Number(epPre))) return null;
  var last2 = ((Math.round(Number(epPre)) % 100) + 100) % 100;   // 円単位で下二桁（負値・小数も安全に）
  var _bands = _elRnBandsAt(Tmid, Tbig);
  for (var i = 0; i < _bands.length; i++) { var b = _bands[i]; if (last2 >= b.from && last2 <= b.to) return b.target - last2; }
  return 0;
}
// 水準線値 ＋ RN前α から判定。水準線未入力／α不明は null＝判定不可（呼び出し側で「RN無しで建てる＋件数を可視化」等を決める）。
function _elRnAutoFrom(levelPrice, preAlpha, Tmid, Tbig) {
  var lv = (levelPrice != null && levelPrice !== "" && !isNaN(Number(levelPrice))) ? Number(levelPrice) : null;
  var a = (preAlpha != null && preAlpha !== "" && !isNaN(Number(preAlpha))) ? Number(preAlpha) : null;
  if (lv == null || a == null) return null;
  return _elRnAutoAt(lv + a, Tmid, Tbig);
}
// 既存記録の「RN加算“前”EP」＝水準線 ＋（採用α − 実RN加算）。渡すalphaは採用α（RN込み）＝ここでRN分を引き戻すのでRN〇/×どちらの記録でも使える。
// null＝判定不可（水準線未入力／α不明）。候補一覧・閾値スイープが共通で使う単一源 2026-07-20e。
function _elRnPreEpOfRec(s, alpha) {
  if (!s) return null;
  var a = (alpha != null && alpha !== "" && !isNaN(Number(alpha))) ? Number(alpha) : null;
  var lv = (s.levelPrice != null && s.levelPrice !== "" && !isNaN(Number(s.levelPrice))) ? Number(s.levelPrice) : null;
  if (a == null || lv == null) return null;
  return lv + (a - _elRnAdd(s));
}
// 既存記録から判定（候補一覧・分析用）。2026-07-20e _elRnPreEpOfRec へ委譲＝「RN前EP」の算出式を単一源化（結果は従来と同一）。
function _elRnAutoOfRec(s, alpha, Tmid, Tbig) {
  return _elRnAutoAt(_elRnPreEpOfRec(s, alpha), Tmid, Tbig);
}
// 既存記録の RN種別（"50"＝中RN／"00"＝大RN／null＝判定不可・ちょうどキリ番）2026-09-02。
// RN〇／×どちらの記録にも使える（_elRnPreEpOfRec がRN分を引き戻すため）＝候補記録も「中／大どちらの候補か」を出せる。
function _elRnKindOfRec(s, alpha) { return _elRnTierAt(_elRnPreEpOfRec(s, alpha)); }
function _elRnKindLabelOfRec(s, alpha) { return _elRnKindLabel(_elRnKindOfRec(s, alpha)); }
// ===== RN加算閾値スイープ（「−何円から〇にすべきか」分析の単一源）2026-07-20e =====
// 運用の自動判定はバンド固定（距離1〜9）だが、分析では距離の上限Tを1件ずつ振って成績を比べる。距離＝RN加算“前”EPの下二桁から直近のキリ番（…50／…00）までの円数。
// 直近キリ番までの距離。1〜49／0＝すでに…50・…00ちょうど（どのTでも動かない＝閾値分析の母数外）／null＝判定不可。
function _elRnDistAt(epPre) {
  if (epPre == null || epPre === "" || isNaN(Number(epPre))) return null;
  var last2 = ((Math.round(Number(epPre)) % 100) + 100) % 100;
  if (last2 === 0 || last2 === 50) return 0;
  return (last2 < 50) ? (50 - last2) : (100 - last2);
}
// どちらのキリ番へ寄せる記録か: "50"＝…50の段（下二桁1〜49）／"00"＝…00の段（51〜99）／null＝判定不可・ちょうど。段別トグルの振り分け用。
function _elRnTierAt(epPre) {
  var d = _elRnDistAt(epPre);
  if (d == null || d <= 0) return null;
  return ((((Math.round(Number(epPre)) % 100) + 100) % 100) < 50) ? "50" : "00";
}
// 閾値T（距離≤T円なら〇にする）でのRN加算額。0＝対象外／>0＝加算額／null＝判定不可。T=9で既定バンド(41-49/91-99)と完全一致・T≥10で…40／…90も含む。
// ⚠️ここは距離だけを見る＝中RN/大RNの区別をしない（スイープ分析用。種別ごとに見たいときは呼び出し側が _elRnTierAt で母数を絞る）。運用の自動判定は種別ごとにTを分ける _elRnAutoAt が正本。
function _elRnAddAtT(epPre, T) {
  var d = _elRnDistAt(epPre);
  if (d == null) return null;
  var t = (T != null && !isNaN(Number(T))) ? Number(T) : 0;
  return (d > 0 && d <= t) ? d : 0;
}
// ===== 応用α（旧「基本α＋追加α増分」を廃止し置換 2026-07-13） =====
// specialUsed(bool)=応用α採用／specialAlpha(number)=独立α値／specialReasons(array)=根拠。旧 addAlphaUsed/addAlphaVal/specialReasons は撤去（移行 _migSpecialAlpha・app-01）。
// 応用αは「基本α部分だけ」を置換＝base-levelα。浮き足・RN・ライン併存(base=1畳み込み)は従来どおり base-levelα の上に上乗せ（採用α＝base-levelα＋浮き足＋RN）。
function _elSpecialUsed(s) { return !!s && s.specialUsed === true; }
// base-levelα（採用αの土台）＝応用α採用時は specialAlpha、通常時は baseAlphaVal。両欠損時は 採用α(alphaVal)−浮き足−RN から逆算。採用α alphaVal ＝ base-levelα ＋ _elUkiAdd ＋ _elRnAdd。全画面のαの正本。
function _elBaseLevelAlpha(s) {
  if (!s) return null;
  if (_elUkiYes(s)) return 0;   // 2026-07-14g 浮き足〇＝土台αを持たない（採用α＝浮き足加算%＋RN のみ）。base-levelは0。移行後 alphaVal=浮き足+RN と整合。
  var _n = function(v) { return (v != null && v !== "" && !isNaN(Number(v))) ? Number(v) : null; };
  if (s.specialUsed === true) { var sp = _n(s.specialAlpha); if (sp != null) return sp; }
  var b = _n(s.baseAlphaVal); if (b != null) return b;
  var tot = _n(s.alphaVal); return (tot == null) ? null : (tot - _elUkiAdd(s) - _elRnAdd(s));
}
// 応用αの根拠（理由）選択肢の既定。data.custom.specialReasons でユーザーが追加/削除/改名可（改名は過去記録の根拠名も追従）。旧 custom.specialReasons から移行。
var _DEF_SPECIAL_REASONS = ["指標線支え"];
// 「RN補正」根拠の判定 2026-08-02（ユーザー要望「応用αの根拠がRN補正の場合はα値の下にRN補正と表示」）。
// signal.specialReasons はユーザー定義の根拠名（配列・未設定はnull）。応用α〇の記録だけが対象＝基本α/浮き足には出さない。
// ⚠️ 根拠マスターでこの名前を改名すると記録側のspecialReasonsは追従する（app-04 _rsnRename）がこの定数は追従しないので、
//    改名したらここも合わせること（名前一致で判定しているため）。
var _EL_RN_ADJ_REASON = "RN補正";
function _elIsRnAdjReason(s) {
  if (!s || !_elSpecialUsed(s)) return false;
  var rs = s.specialReasons;
  return Array.isArray(rs) && rs.indexOf(_EL_RN_ADJ_REASON) >= 0;
}
// 浮き足加算の欄を表示・算入する対象シグナル名の集合 2026-07-07（ユーザー決定＝両方に付ける）。
// 2026-07-07f: 底抜け水準線OS→底抜けラインOSへ統合改名（migrateData _migSignalRename2）＝既定は1本に。
// 後方互換: custom.ukiSignalNames(配列)があれば優先／旧custom.ukiSignalName(単一)も常に対象へ含める。下流(_elUkiYes/_elUkiAdd/記録帳の浮き足分析)はsignal.ukiUsed駆動でシグナル名非依存＝この集合はフォーム(app-05)/EPナビ(app-04)の「欄を出すか」ゲート専用。
var _UKI_DEFAULT_SIGNALS = ["底抜けラインOS"];
function _elUkiSignalNames(custom) {
  var out = (custom && Array.isArray(custom.ukiSignalNames) && custom.ukiSignalNames.length) ? custom.ukiSignalNames.slice() : _UKI_DEFAULT_SIGNALS.slice();
  if (custom && custom.ukiSignalName && out.indexOf(custom.ukiSignalName) < 0) out.push(custom.ukiSignalName);
  return out;
}
// （旧 _DEF_SPECIAL_REASONS は _DEF_SPECIAL_REASONS へ統合＝2026-07-13 応用α化）

// ===== 不算入(計算・データ算入オフ=includeInTotal===false)の可視化ヘルパー 2026-06-18 =====
function _elIsExcluded(s) { return !!(s && (s.includeInTotal === false || s.passThrough === true)); }
// スルー判定（実エントリー3択の第3状態 2026-07-06）: シグナルは出たが判断の土俵に乗せなかった記録＝計算は不算入と同経路・見た目は灰色（不算入の水色と区別）。
function _elIsThru(s) { return !!(s && s.passThrough === true); }
// 要審議判定（実エントリー第4状態 2026-07-14c）: 無エントリー扱い。2026-07-18gで合計損益にも算入（見送りと同じ＝×宣言が無ければ仮想損益で（）内）。スルーと違い分析母数(_elInclTotal)にも算入。見た目はピンク。
function _elIsReview(s) { return !!(s && s.review === true); }
// 表の「取引」列のスルー表示 2026-10-18: スルーと要審議は同時に付けられる（集計はスルー優先＝不算入）。両方なら「ス・審」。
function _elThruLbl(s) {
  var th = React.createElement("span", { title: "スルー", style: { color: "#6B7280", fontWeight: 700, fontSize: 11 } }, "ス");
  if (!_elIsReview(s)) return th;
  return React.createElement("span", { title: "スルー＋要審議（集計はスルー扱い＝合計・分析に入らない）", style: { whiteSpace: "nowrap" } }, th,
    React.createElement("span", { style: { color: "#9CA3AF", fontSize: 9 } }, "・"),
    React.createElement("span", { style: { color: "#DB2777", fontWeight: 700, fontSize: 11 } }, "審"));
}
// 2026-11-20 表の「エントリー」列（旧 取引）の言葉：エントリー／見送り／スルー／要審議。見送り・スルーと要審議は縦に並べる（要審議が下）。okCol＝エントリーの色（表ごと）。
function _elTradeLbl(s, entered, okCol, date) {
  var _mk = function(k, txt, col) { return React.createElement("span", { key: k, style: { display: "block", color: col, fontWeight: 700, fontSize: 11, lineHeight: 1.25, whiteSpace: "nowrap" } }, txt); };
  var _rv = _elIsReview(s);
  if (entered) { var _e = _mk("e", "エントリー", okCol || "#2E7D32"); return _rv ? React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center" } }, _e, _mk("r", "要審議", "#DB2777")) : _e; }   // 2026-11-29f あり＋要審議
  var top = _elIsThru(s) ? _mk("t", "スルー", "#6B7280") : _mk("m", _elMissWord(s, date), "#999");   // 2026-11-29f 要審議は4択と別の印＝言葉は常に出す   // 2026-11-29 12/1以降は「見逃し」
  var bot = _rv ? _mk("r", "要審議", "#DB2777") : null;
  if (top && bot) return React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center" } }, top, bot);
  return top || bot;
}
// 2026-11-20 表の「エントリー」欄＝上に E の印・下に取引の言葉（v702で上下入れ替え）。E の印（○×・未達・同値・(+7)・確定待ち等）。確度の札は「E確度」欄へ移したのでここでは出さない。
var _EL_NO_KD = false;
function _elEntryCell(s, entered, alpha, cutLine, okCol, date) {
  var _mb = _elKikiBadge(s, "miss", date);   // 🛡 危機一髪（スルー／見逃し・見送り）2026-11-29b
  var _c0 = _elEntryCell0(s, entered, alpha, cutLine, okCol, date);
  return _mb ? React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center" } }, _c0, _mb) : _c0;
}
function _elEntryCell0(s, entered, alpha, cutLine, okCol, date) {
  var top = _elTradeLbl(s, entered, okCol, date);
  if (alpha == null) return top;
  // 2026-11-20 確定待ち・直上VAPの札と(+16)は出さない。確度Bは ①（基準ライン）・②（確定待ちor直上VAP）の印を2行で（ユーザー指示）
  var e, _real = _elBReal(s), _sd = _elBMixOn(_real, alpha) ? _elSplitDef(_real, alpha) : null;   // 確度B・D（分割）2026-11-22
  if (_sd) {
    var _row = function(k, mk, rec, al) { return React.createElement("span", { key: k, style: { display: "inline-flex", alignItems: "center", gap: 2, whiteSpace: "nowrap", lineHeight: 1.15 } },
      React.createElement("span", { style: { fontSize: 10, fontWeight: 800, color: "#9A3412" } }, mk + "："), _epEJudge(rec, al).node); };
    e = React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "flex-start" } },
      _row("b1", "①", _sd.sA, _sd.aA), _row("b2", "②", _sd.sC, _sd.aC));
  } else e = _epEJudge(s, alpha).node;
  return React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 2 } }, e, top);   // 2026-11-20 〇などEの印が上・言葉が下（ユーザー指示）
}
// 2026-11-20 表の「E確度」欄：A/B/C/D の文字だけ（色は確度の札と同じ）。未設定は「—」。
function _elKakudoCell(s) {
  var _kb = _elKikiBadge(s, "kd");   // 🛡 危機一髪（確度）2026-11-29b
  var _c0 = _elKakudoCell0(s);
  return _kb ? React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center" } }, _c0, _kb) : _c0;
}
function _elKakudoCell0(s) {
  var k = _kakudoOf(s);
  if (!k) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  var c = _KAKUDO_COL[k];
  var _l = React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: c.fg } }, k);
  if (!_kdShares(k)) return _l;
  return React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1.2 } }, _l,   // E・F は下に株数 2026-11-25
    React.createElement("span", { style: { fontSize: 9.5, fontWeight: 700, color: c.fg, whiteSpace: "nowrap" } }, (k === "F" ? "①" : "") + _dSharesOf(s) + "株"));
}
// ===== 仮シグナル（シグナルではあるが合計に算入しないジャンル）2026-09-22 ユーザー決定 =====
// マスターは custom.provSignalTags（通常の custom.signalTags とは別リスト・排他）。
// 記録側は保存時に includeInTotal=false / includeInData=true / provisional=true を立てる＝
// **新しい除外チャネルは作らず、既存の「金額母数(_elInclTotal)／分析母数(_elInclData)」の分離にそのまま乗せる**。
//   ・_elInclTotal が false → 金額から外れる。時間かぶりの母数も _elInclTotal/_elInclTotalAmt で絞られているので
//     **枠を占有しない**＝同時刻に通常シグナルがあればそちらが普通に算入される（従来の時間かぶりルールのまま）。
//   ・_elInclData が true → 分析母数に残る＝件数・到達・勝率は従来どおり数える（アプリ全体の規約に一致）。
// provisional フラグは表示（緑の「仮」バッジ）と昇格時の対象特定にだけ使い、算入判定そのものには使わない。
function _elProvTags(data) { var c = (data && data.custom) || {}; return Array.isArray(c.provSignalTags) ? c.provSignalTags : []; }
function _elIsProvisional(s) { return !!(s && s.provisional === true); }
// タグ名が仮シグナルか。フォームの排他判定用。
function _elIsProvTag(data, t) { return !!t && _elProvTags(data).indexOf(t) >= 0; }
// 昇格（仮→通常）2026-09-22 ユーザー決定: タグを provSignalTags から signalTags へ移し、
// そのタグを使っていた過去記録の算入フラグも解除する＝**過去の合計も算入に変わる**（ユーザー指定）。
// ⚠️仮タグを複数持つ記録は「全部昇格して初めて」算入に変わる。1つでも仮が残っていれば仮のまま＝
//   通常タグと仮タグが混ざった記録を作らない（フォーム側の排他と辻褄を合わせる）。
// ⚠️算入に変わった記録は _elInclTotal を通るようになるので**時間かぶりの母数に入る**。
//   過去日は collPickSince より前なので自動確定され選抜待ちは出ないが、その日の合計は変わりうる（従来の時間かぶりルールどおり）。
// 手で「不算入」にしていた記録（provisional が立っていない）は触らない。
function _elProvPromoteData(prev, nm) {
  var custom = Object.assign({}, (prev && prev.custom) || {});
  var prov = (Array.isArray(custom.provSignalTags) ? custom.provSignalTags : []).filter(function(t) { return t !== nm; });
  var sig = (Array.isArray(custom.signalTags) ? custom.signalTags : []).slice();
  if (sig.indexOf(nm) < 0) sig.push(nm);
  custom.provSignalTags = prov;
  custom.signalTags = sig;
  var charts = Object.assign({}, (prev && prev.charts) || {});
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c || !Array.isArray(c.signals)) return;
    var hit = false;
    var ns = c.signals.map(function(sg) {
      if (!sg || sg.provisional !== true) return sg;
      var tags = (Array.isArray(sg.tags) && sg.tags.length) ? sg.tags : (sg.tag ? [sg.tag] : []);
      if (tags.indexOf(nm) < 0) return sg;
      hit = true;
      return Object.assign({}, sg, { provisional: null, includeInTotal: true, includeInData: true });
    });
    if (hit) charts[ck] = Object.assign({}, c, { signals: ns });
  });
  return Object.assign({}, prev, { custom: custom, charts: charts });
}
// 降格（通常→仮）2026-11-05 ユーザー要望「レンジ崩れを仮シグナルに降格」＝_elProvPromoteData の逆。
//   タグを signalTags から provSignalTags へ移し、そのタグの過去記録も仮にする（provisional=true・includeInTotal=false＝合計から外れる・分析には残す）＝ユーザー決定。
//   ⚠️通常シグナルが他にも付いている記録は通常のまま（全部が仮になった記録だけ仮へ）＝通常と仮が混ざった記録を作らない（昇格と対称）。
function _elProvDemoteHit(sg, nm, prov) {
  if (!sg || sg.provisional === true) return false;
  var tags = (Array.isArray(sg.tags) && sg.tags.length) ? sg.tags : (sg.tag ? [sg.tag] : []);
  if (tags.indexOf(nm) < 0) return false;
  if (sg.isCustomTag) return false;
  return tags.every(function(t) { return t === nm || prov.indexOf(t) >= 0; });
}
function _elProvDemoteData(prev, nm) {
  var custom = Object.assign({}, (prev && prev.custom) || {});
  var sig = (Array.isArray(custom.signalTags) ? custom.signalTags : []).filter(function(t) { return t !== nm; });
  var prov = (Array.isArray(custom.provSignalTags) ? custom.provSignalTags : []).slice();
  if (prov.indexOf(nm) < 0) prov.push(nm);
  custom.signalTags = sig;
  custom.provSignalTags = prov;
  var charts = Object.assign({}, (prev && prev.charts) || {});
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c || !Array.isArray(c.signals)) return;
    var hit = false;
    var ns = c.signals.map(function(sg) {
      if (!_elProvDemoteHit(sg, nm, prov)) return sg;
      hit = true;
      return Object.assign({}, sg, { provisional: true, includeInTotal: false, includeInData: sg.includeInData === false ? false : true });
    });
    if (hit) charts[ck] = Object.assign({}, c, { signals: ns });
  });
  return Object.assign({}, prev, { custom: custom, charts: charts });
}
function _elProvDemoteCount(prev, nm) {
  var prov = (Array.isArray(prev && prev.custom && prev.custom.provSignalTags) ? prev.custom.provSignalTags : []).concat([nm]);
  var charts = (prev && prev.charts) || {}, n = 0;
  Object.keys(charts).forEach(function(ck) { var c = charts[ck]; if (!c || !Array.isArray(c.signals)) return; c.signals.forEach(function(sg) { if (_elProvDemoteHit(sg, nm, prov)) n++; }); });
  return n;
}
// 昇格したときに算入へ変わる記録の件数（確認ダイアログで件数を出すため）。
function _elProvPromoteCount(prev, nm) {
  var prov = (Array.isArray(prev && prev.custom && prev.custom.provSignalTags) ? prev.custom.provSignalTags : []).filter(function(t) { return t !== nm; });
  var charts = (prev && prev.charts) || {}, n = 0;
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c || !Array.isArray(c.signals)) return;
    c.signals.forEach(function(sg) {
      if (!sg || sg.provisional !== true) return;
      var tags = (Array.isArray(sg.tags) && sg.tags.length) ? sg.tags : (sg.tag ? [sg.tag] : []);
      if (tags.indexOf(nm) < 0) return;
      n++;
    });
  });
  return n;
}
// 明細行/カード用の緑バッジ。既存の不算入(水色)・スルー(灰)・要審議(ピンク)・被り除外(紫)と色が重ならないようにしている。
function _elProvBadge(extra) {
  return React.createElement("span", { title: "仮シグナル: 合計損益には算入しません（件数・到達・勝率と分析母数には残ります）",
    style: Object.assign({ display: "inline-block", fontSize: 9, fontWeight: 800, color: "#15803D",
      background: "#DCFCE7", border: "1px solid #86EFAC", borderRadius: 3, padding: "0 4px",
      whiteSpace: "nowrap", lineHeight: 1.5, verticalAlign: "middle" }, extra || {}) }, "仮");
}
// 選定外（その日の選定銘柄でない銘柄の記録）2026-11-25 ユーザー要望「選定外とわかるように」：選定銘柄方式の日（app-04 _dsTrioMode）で、
//   合計に入らない記録のうち銘柄がその日の選定に無いものは「不算入」ではなく橙の「選定外」。スルー・仮シグナルは元の印と両方出す（2026-11-25b ユーザー決定）。
//   記録→銘柄・日付は data.charts から引く（_SN_SEL_DATA＝app-08 がレンダー時に書く・オブジェクトとidの両方で引く）。
var _SN_SEL_DATA = null, _selLocCache = { ch: null, obj: null, id: null };
function _elSelOutRec(data, r) {
  if (!data || !r || !r.stock || !r.date || typeof _dsTrioMode !== "function" || !_dsTrioMode(r.date)) return false;
  return !_dsInTotal(data, r.date, r.stock);   // スポット銘柄は選定外にしない 2026-11-25
}
// 2026-12-02b 選定外の銘柄の記録（ユーザー決定・作り直し）：選定外は実エントリーの選択肢ではなく自動の印（フォームの見出しの右に橙の「選定外」・外せない）。
//   実エントリーは あり（本当に入った）／見送り／スルー から選ぶ（見逃しは選べない）。選定外の見送り・スルーは選定銘柄の集計（月間・週間の内訳・見送りコスト・理由・判断の精度）に入れない。
//   ありは今までどおり数える。選定外かどうかは保存せず毎回その日の選定から判定（_elSelOutSig）。
function _elSelOutSkip(s) { return !!s && s.entered !== true && _elSelOutSig(s); }
function _elSelOutSig(s) {
  var d = _SN_SEL_DATA;
  if (!s || !d || !d.charts) return false;
  if (_selLocCache.ch !== d.charts) {
    var om = (typeof WeakMap === "function") ? new WeakMap() : null, im = {};
    Object.keys(d.charts).forEach(function(ck) {
      var i = ck.lastIndexOf("_"), c = d.charts[ck]; if (i < 0 || !c || !Array.isArray(c.signals)) return;
      var loc = { stock: ck.slice(0, i), date: ck.slice(i + 1) };
      c.signals.forEach(function(sg) { if (!sg) return; if (om) om.set(sg, loc); if (sg.id != null) im[String(sg.id)] = loc; });
    });
    _selLocCache = { ch: d.charts, obj: om, id: im };
  }
  var loc = (_selLocCache.obj && _selLocCache.obj.get(s)) || (s.id != null ? _selLocCache.id[String(s.id)] : null);
  return !!loc && _elSelOutRec(d, { stock: loc.stock, date: loc.date, signal: s });
}
function _elSelOutBadge(s, extra) {   // 選定外なら橙の「選定外」・それ以外は null
  if (!_elSelOutSig(s)) return null;
  return React.createElement("span", { title: "選定外：その日の選定銘柄ではない銘柄の記録（合計に算入しない）", style: Object.assign({ display: "inline-block", fontSize: 9, fontWeight: 800, color: "#C2410C", background: "#FFEDD5", border: "1px solid #FDBA74", borderRadius: 3, padding: "0 4px", whiteSpace: "nowrap", lineHeight: 1.5, verticalAlign: "middle" }, extra || {}) }, "選定外");
}
function _elSelOutDiv(s) { var b = _elSelOutBadge(s); return b ? React.createElement("div", { style: { marginTop: 1 } }, b) : null; }
// 「不算入」水色バッジ（行/カードに付ける）。選定外は橙の「選定外」2026-11-25・スルーかつ選定外は両方。
function _elNotInclBadge(extra, s) {
  var _thru = _elIsThru(s), _so = _elSelOutBadge(s, extra);
  if (_so && !_thru) return _so;
  if (_so) return React.createElement("span", { style: { display: "inline-flex", gap: 3, flexWrap: "wrap", justifyContent: "center" } }, _elNotInclBadge0(extra, s), _so);
  return _elNotInclBadge0(extra, s);
}
function _elNotInclBadge0(extra, s) {
  var _thru = _elIsThru(s);
  return React.createElement("span", { title: _thru ? "スルー（合計・データ分析に算入しない記録）" : "計算・データに算入しない記録",
    style: Object.assign({ display: "inline-block", fontSize: 9, fontWeight: 800, color: _thru ? "#4B5563" : "#0284C7",
      background: _thru ? "#E5E7EB" : "#E0F2FE", border: "1px solid " + (_thru ? "#9CA3AF" : "#7DD3FC"), borderRadius: 3, padding: "0 4px",
      whiteSpace: "nowrap", lineHeight: 1.5, verticalAlign: "middle" }, extra || {}) }, _thru ? "スルー" : "不算入");
}
// 合計から外れた記録のバッジ（スルー／不算入／データのみ）2026-07-29。
// 旧: 各表の行が _elIsExcluded だけを見てバッジを出していたため、includeInTotal 未設定の選外銘柄
//   （_isDataOnly 側でしか落ちない記録・app-05.js:3135 で両者は排他）が無印のまま合計から静かに消え、
//   「行は見えているのに合計に入らない・理由も出ない」状態になっていた。合計に入らない理由を必ず1つ出す。
// r={stock,date,signal}。合計に入る記録では null を返す。
function _elOutOfTotalBadge(data, r) {
  var s = r && r.signal;
  if (!s) return null;
  if (_elIsProvisional(s)) { var _pso = _elSelOutBadge(s); return _pso ? React.createElement("span", { style: { display: "inline-flex", gap: 3, flexWrap: "wrap", justifyContent: "center" } }, _elProvBadge(), _pso) : _elProvBadge(); }   // 仮＋選定外は両方 2026-11-25b
  if (_elIsExcluded(s)) return _elNotInclBadge(null, s);
  if (_elVapUnsetRec(r)) return _elVapUnsetBadge();
  if (_isDataOnly(data, r)) return React.createElement("span", {
    title: "その日の「本日の取引銘柄」に指定しなかった候補銘柄の記録＝データのみ（分析母数には残すが合計からは外す）",
    style: { display: "inline-block", fontSize: 9, fontWeight: 800, color: "#4338CA",
      background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 3, padding: "0 4px",
      whiteSpace: "nowrap", lineHeight: 1.5, verticalAlign: "middle" } }, "データのみ");
  return null;
}
// 不算入行に重ねるstyle（淡色＋水色の左ライン＋淡い水色背景）。既存rowスタイルへ Object.assign で合成。
function _elNotInclRowStyle(s) {
  if (_elIsThru(s)) return { opacity: 0.6, background: "#F5F5F4", borderLeft: "3px solid #9CA3AF" };
  // 仮シグナルは includeInTotal=false なので、先に見ないと下の不算入(水色)に吸われる。
  // 分析母数には残る＝読む対象なので、スルー/不算入と違って**文字は薄くしない**（opacityを掛けない）。
  // 2026-11-22 ユーザー要望「不算入だと分かるように」＝行全体を半透明に（背景・左線は今のまま）。
  if (_elIsProvisional(s)) return { opacity: 0.55, background: "#F0FDF4", borderLeft: "3px solid #4ADE80" };
  return _elIsExcluded(s) ? { opacity: 0.65, background: "#EFF8FF", borderLeft: "3px solid #38BDF8" } : null;   // 不算入行の文字＝α詳細表の参考行と同じ0.65（2026-07-23 ユーザー要望・スルーは0.6据置）
}
// 行スタイル統合版（2026-07-08）: スルー(灰)/不算入(水色)に加え、時間かぶりで除外された記録（良い方）を薄紫で行全体色分け。
// 要審議(第4状態)は合計に算入する記録なので、スルーのようなopacityフェードはかけず薄ピンク背景＋ピンク左線で行全体をウォッシュ（文字は薄くしない）2026-07-18。
// 優先順位はスルー/不算入が先（被り除外の母数=算入のみなので実際には排他）。要審議はその次・被り除外より前。r={stock,date,signal}・dataが無い呼び出しは従来どおり。
function _elRowStyleWithColl(data, r, scope) {
  // 2026-11-26 時間被りで合計に入らない記録（被り選外）は、要審議・指値同値などほかの色の行でも薄くする（ユーザー指示）。銘柄別の表でも全銘柄で見て判定。
  if (data && r && r.signal && scope && _elCollExcluded(data, r, null)) scope = null;
  var _st0 = _elRowStyleWithColl0(data, r, scope);
  if (data && r && r.signal && _elCollExcluded(data, r, scope) && !(_st0 && _st0.opacity != null)) return Object.assign({}, _st0 || {}, { opacity: 0.55 });
  return _st0;
}
function _elRowStyleWithColl0(data, r, scope) {
  var st = _elNotInclRowStyle(r && r.signal);
  if (st) return st;
  if (r && r.signal && _elIsReview(r.signal)) return { background: "#FCE7F3", borderLeft: "3px solid #EC4899" };
  // 指値同値（未約定・合計外）＝灰色＋斜線 2026-10-05。background を先に置き backgroundImage を後から重ねる（順序を逆にするとショートハンドに消される）
  if (_elEqRow(r)) return { background: "#F3F4F6", backgroundImage: "repeating-linear-gradient(45deg,#E5E7EB 0 4px,transparent 4px 10px)", borderLeft: "3px solid #5DCAA5" };
  if (!data) return null;
  // 未達（建玉なし）は斜線ハッチを重ねる＝「枠はあるが中身が無い」ことを背景でも示す（案4 2026-08-19）。
  // backgroundを先に置きbackgroundImageを後から重ねる順序を守る（逆にすると背景ショートハンドに消される）。
  var _na = !!(_elCollNa(data, r, scope) && _elCollGroupOf(data, r, scope));
  var _hatch = _na ? { backgroundImage: "repeating-linear-gradient(45deg,#EFF3F7 0 5px,transparent 5px 11px)" } : null;
  // 選抜待ちは赤系。合計から外れている点は被り除外と同じだが、原因が違うので色を分ける 2026-08-19。
  if (_elCollPending(data, r, scope)) return Object.assign({ background: "#FFF9F9", borderLeft: "3px solid #EF4444" }, _hatch || {});
  if (_elCollExcluded(data, r, scope)) return Object.assign({ opacity: 0.55, background: "#F5F3FF", borderLeft: "3px solid #A78BFA" }, _hatch || {});
  if (_na) return Object.assign({ borderLeft: "3px solid #CBD5E1" }, _hatch);
  return null;
}
// 水色ドット（銘柄タブ/カレンダー用）。countを渡すとタイトルに件数。
function _elExclDot(count, extra) {
  return React.createElement("span", { title: (count ? "不算入 " + count + "件" : "不算入の記録あり"),
    style: Object.assign({ display: "inline-block", width: 7, height: 7, borderRadius: "50%",
      background: "#38BDF8", boxShadow: "0 0 0 1px #fff", flexShrink: 0 }, extra || {}) });
}
// signals配列の不算入件数。
function _elExclCountSigs(signals) {
  if (!Array.isArray(signals)) return 0;
  var n = 0; for (var i = 0; i < signals.length; i++) { if (signals[i] && _elIsExcluded(signals[i])) n++; }
  return n;
}
// recs配列([{signal}])の不算入件数。
function _elExclCountRecs(recs) {
  if (!Array.isArray(recs)) return 0;
  var n = 0; for (var i = 0; i < recs.length; i++) { if (recs[i] && _elIsExcluded(recs[i].signal)) n++; }
  return n;
}
// その日その銘柄(charts[stock_date])に不算入があるか/件数。
function _elDayStockExclCount(data, stock, date) {
  var c = data && data.charts && data.charts[stock + "_" + date];
  return c ? _elExclCountSigs(c.signals) : 0;
}
// その日(全銘柄)の不算入件数。
function _elDayExclCount(data, date) {
  var charts = (data && data.charts) || {}, n = 0, suf = "_" + date;
  for (var k in charts) { if (charts.hasOwnProperty(k) && k.length > suf.length && k.slice(-suf.length) === suf) n += _elExclCountSigs(charts[k].signals); }
  return n;
}
// 紫ドット（時間かぶり除外・銘柄タブ/カレンダー用）2026-07-08。不算入(水色)と別チャンネルで両立。
function _elCollDot(count, extra) {
  return React.createElement("span", { title: (count ? "被り除外 " + count + "件（時間かぶりで合計から除外）" : "時間かぶり除外あり"),
    style: Object.assign({ display: "inline-block", width: 7, height: 7, borderRadius: "50%",
      background: "#A78BFA", boxShadow: "0 0 0 1px #fff", flexShrink: 0 }, extra || {}) });
}
// その日その銘柄の時間かぶり除外件数。scope省略時はその銘柄自身（同一銘柄内＝ChartSection/銘柄別ビューと一致）。
function _elDayStockCollCount(data, stock, date, scope) {
  var c = data && data.charts && data.charts[stock + "_" + date];
  if (!c || !Array.isArray(c.signals)) return 0;
  var sc = (scope === undefined) ? stock : scope;
  var n = 0; for (var i = 0; i < c.signals.length; i++) { var s = c.signals[i]; if (s && _elCollExcludedSig(data, stock, date, _compatSignal(s), sc)) n++; }
  return n;
}
// その日(全銘柄)の時間かぶり除外件数（全銘柄横断＝本日/カレンダーの合計と同じ母数）。
function _elDayCollCount(data, date) {
  var charts = (data && data.charts) || {}, n = 0, suf = "_" + date;
  for (var k in charts) {
    if (!charts.hasOwnProperty(k) || k.length <= suf.length || k.slice(-suf.length) !== suf) continue;
    var stock = k.slice(0, k.length - suf.length), sigs = charts[k].signals;
    if (!Array.isArray(sigs)) continue;
    for (var i = 0; i < sigs.length; i++) { var s = sigs[i]; if (s && _elCollExcludedSig(data, stock, date, _compatSignal(s), null)) n++; }
  }
  return n;
}





function _compatSignal(sig) {
  if (!sig) return sig;
  var s = Object.assign({}, sig);
  
  if (s.entered === undefined && s.didTrade !== undefined) {
    s.entered = (s.didTrade === "yes");
  }
  
  if ((s.maxPnl == null || s.maxPnl === "") && s.expectedPnl !== undefined && s.expectedPnl !== "") {
    var ep = Number(s.expectedPnl);
    if (!isNaN(ep)) {
      s.maxPnl = Math.abs(ep);
      s.maxPnlSign = ep >= 0 ? "+" : "-";
    }
  }
  return s;
}




function _tradeAlphaChip(s, extra) {
  if (!s || s.tradeAlpha == null) return null;
  return React.createElement("span", { title: "取引時の採用α値",
    style: Object.assign({ display: "inline-block", fontSize: 9, fontWeight: 700, color: "#0369A1",
      background: "#F0F9FF", border: "1px solid #BAE6FD", borderRadius: 3, padding: "0 3px",
      marginRight: 3, verticalAlign: "middle", whiteSpace: "nowrap" }, extra || {}) }, "α" + s.tradeAlpha);
}
function _vcol(n, isRed) {
  // 数値が大きいほど明るい色に（小さいほど濃い色）。
  var v = Math.abs(n || 0);
  if (isRed) {
    if (v >= 20) return "#EF4444";
    if (v >= 15) return "#DC2626";
    if (v >= 10) return "#B91C1C";
    return "#991B1B";
  } else {
    if (v >= 20) return "#22C55E";
    if (v >= 15) return "#16A34A";
    if (v >= 10) return "#15803D";
    return "#14532D";
  }
}
function _elSignedVal(v, sign) {
  var n = Number(v);
  if (!isFinite(n)) return null;
  return sign === "-" ? -Math.abs(n) : Math.abs(n);
}




var _OS_GRADE_ALPHA = { A: 20, B: 15, C: 10, D: 5, E: 0 };
// 予想OS度(難易度 A/B/C/D/E)から各記録のα値を決定。未設定(予想OS度なし)は従来どおり10。
function _gradeAlpha(difficulty) {
  return (difficulty != null && _OS_GRADE_ALPHA[difficulty] != null) ? _OS_GRADE_ALPHA[difficulty] : 10;
}
var _elHoliMemo = { d: undefined, set: null };   // 頻度ゲート用の休場日カレンダーのメモ 2026-07-15g: _buildHolidayDateSetは重いのでdata参照ごとに1回だけ構築（_elAlphaInfoは毎レコード呼ばれるため）。
function _elAlphaInfo(r, data) {
  _elRnTMidCur = _elRnTMid(data); _elRnTBigCur = _elRnTBig(data);   // RN加算の閾値T（中＝custom.rnThresholdMid／大＝custom.rnThresholdBig・未設定は旧custom.rnThreshold→既定9）のモジュール同期 2026-08-17e／2026-09-02 中大分割。前提損切り値と同じ理由でここに置く＝全画面のaiOf構築が必ず通る単一地点
  if (typeof _elAnaCut === "function") _elAnaCutCur = _elAnaCut(data);   // 前提損切り値のモジュール同期（2026-07-13b）: 全画面のaiOfはここを通るため、推奨α分析(app-06のpick群)が常に最新のcustom.anaCutPremiseを読める
  if (data && typeof _buildHolidayDateSet === "function") { if (_elHoliMemo.d !== data) { _elHoliMemo.d = data; _elHoliMemo.set = _buildHolidayDateSet(data.trades, (data.custom || {}).eventCategories); } _elHoliCur = _elHoliMemo.set; }   // 頻度ゲートの休場日カレンダー同期 2026-07-15g: 選定の_freqOkが表示の頻度列と同じ「祝日も除外」で評価するため（土日のみだと祝日ぶんゲート頻度が高く出て4円等を誤除外）。dataごとにメモ。
  if (typeof _elAnaReach === "function") _elAnaReachCur = _elAnaReach(data);   // 到達率下限のモジュール同期（2026-07-13）: 基本α★(_elBaseAlphaPick)が最新のcustom.anaReachFloorを読める
  if (typeof _elSpecialMinDecided === "function") _elSpecialMinDecidedCur = _elSpecialMinDecided(data);   // 根拠別応用αの下限(プール件数)のモジュール同期（2026-07-13）: EPナビ_epnSpecialRecoFromが最新のcustom.specialMinDecidedを読める
  var c = (data && data.charts) ? data.charts[r.stock + "_" + r.date] : null;
  var s = r && r.signal;
  return {
    // 採用α値は各エントリー記録(signal.alphaVal)固有。未設定なら各記録の予想OS度α
    alpha: (s && s.alphaVal != null && s.alphaVal !== "") ? Number(s.alphaVal) : _gradeAlpha(s && s.difficulty),
    cutLine: (c && c.cutLine != null) ? Number(c.cutLine) : 15
  };
}
// 各記録の採用α(signal.alphaVal)の内訳「（基本α+追加α）」をα値欄の数値の下に出す小ノード（2026-06-24）。baseAlphaVal/addAlphaValから算出（片方欠損は合計から逆算）。基本αが無い旧記録、または表示中αが内訳の合計と異なる（α値シミュ中）場合はnull＝内訳を出さない。
// 追加α3状態(addAlphaUsed)対応 2026-06-25: 未選択(true/false以外)は「（未選択）」表記・×不要(add=0)は「（基本α）」表記(例（10）＝基本αだけを括弧で・円なし・2026-06-25f：当初は非表示にしていたが誤解で、本来は基本αを括弧表示が正)・〇要(add>0)は「（基本+追加）」。
// 2026-06-25e: 「（未選択）」は新形式記録(baseAlphaVal有り)で addAlphaUsedが〇/×以外(=未選択)なら表示＝《不算入記録でも出す》(ユーザー要望: 不算入でも追加αの〇×が未選択なら（未選択）を表記)。旧記録(baseAlphaVal無し=base==nullで早期null返し)だけは追加α3状態の概念が無いため対象外。先回の「（不算入）」表記・不算入での（未選択）抑止・旧記録への（未選択）付与はすべて撤回。
// 浮き足加算α値(uki=floor(ukiVal/2))対応 2026-07-03: 3要素（基本+浮+追加）。浮き足分は「浮」を付けて追加αと区別（例（10+浮8+5）/（10+浮8））。整合チェックは base+uki+add===dispAlpha。
function _elAlphaBreakdownNode(s, dispAlpha) { if (!s) return null; var _bdStyle = { fontSize: 9, color: "#94A3B8", fontWeight: 600, lineHeight: 1.1, marginTop: 1, fontVariantNumeric: "tabular-nums" }; var _rn = _elRnAdd(s); var _rnNode = _rn > 0 ? React.createElement("span", { style: { color: "#1D4ED8" } }, " ＋RN" + _rn) : null; if (_elUkiYes(s)) { return React.createElement("div", { style: _bdStyle }, "（", React.createElement("span", { style: { color: "#15803D", fontWeight: 700 } }, "浮" + _elUkiAdd(s)), _rnNode, "）"); } var base = _elBaseLevelAlpha(s); if (base == null) return null; var _sp = _elSpecialUsed(s); return React.createElement("div", { style: _bdStyle }, "（", React.createElement("span", { style: { color: _sp ? "#9A3412" : "#0369A1", fontWeight: 700 } }, (_sp ? "応" : "基") + base), _rnNode, "）"); }   // 2026-07-18 「計」化: 土台α部に種別マーカー（基/応/浮）＋種別色太字、RNは青。全体「（基１ ＋RN8）」。加算があるとき_elAlphaTypeCellのラベルは「計」（値は合計）。
// 表示用α（採用α全体＝基本/応用＋浮き足＋RN）2026-07-14f: 浮き足を合計α値に戻したのでα値欄は採用α全体を表示（旧07-12eは−浮き足で水準線側に出していた＝失効）。保存alphaVal/EP/損益は不変。
function _elAlphaShown(s, a) { var n = (a != null && a !== "" && !isNaN(Number(a))) ? Number(a) : null; return (n == null) ? a : n; }
// α値セル本体（2026-07-13）: 基本α/応用αの別を「基本」(青#0369A1)/「応用」(赤#DC2626)ラベル＋α値(浮き足除く)の2段で表示。折衷＝浮き足/RN加算があるときだけ内訳（基本α値）を3段目に出す。alphaはnullで「—」。
function _elAlphaTypeCell(s, alpha) {
  if (alpha == null || alpha === "") return React.createElement("span", { style: { color: "#ddd" } }, "—");
  var _isUki = _elUkiYes(s);
  var sp = _isUki ? _elUkiSpecialUsed(s) : _elSpecialUsed(s);
  var col = _isUki ? "#15803D" : (sp ? "#DC2626" : "#0369A1");
  // VAP値（8/20以降）の色 2026-10-07（ユーザー指示「0円は青・1円以上は赤」）。基本/応用の色分けは無いので値だけで決める。
  if (!_isUki && (_EL_UI_VAP || _vapOf(s) != null)) col = (Number(alpha) >= 1) ? "#DC2626" : "#0369A1";
  var hasRn = _elRnAdd(s) > 0;   // 「計」＝RN加算が乗って値が合計（種別α＋RN）になったときだけ。浮き足のみ/RN無しは値＝種別αそのものなので種別ラベル 2026-07-18b
  var _label = hasRn ? "計" : (_isUki ? (sp ? "浮き応用" : "浮き基本") : (sp ? "応用" : "基本"));   // RN>0＝「計」＋内訳（基/応/浮 ＋RN）。RN無し＝種別ラベル（基本/応用/浮き基本/浮き応用）・内訳なし。
  return React.createElement("div", { style: { lineHeight: 1.2 } },
    (_EL_UI_VAP || _vapOf(s) != null) ? null : React.createElement("div", { style: { fontSize: 9, fontWeight: 700, color: col } }, _label),   // VAP枠(8/20以降)に基本/応用/浮き足の種別は無い 2026-10-05
    React.createElement("div", { style: { color: col, fontWeight: 600, fontVariantNumeric: "tabular-nums" } }, _elAlphaShown(s, alpha) + "円"),
    // VAP補正の内訳（読み値・補正）2026-10-19。採用VAP（＝alpha）を表示している行だけ＝試算で別のαを渡したときは出さない。
    ((_vapAdjOf(s) !== 0 || _rnAdjOf(s) !== 0) && _vapOf(s) != null && Number(alpha) === _epOwnAlpha(s)) ? React.createElement("div", { title: "読んだVAP値 " + _vapOf(s) + "円 に補正 " + _vapAdjOf(s) + "円" + (_rnAdjOf(s) ? "・RN補正 " + _rnAdjOf(s) + "円" : "") + " を当てた採用VAP", style: { fontSize: 9, color: "#94A3B8", fontWeight: 600, whiteSpace: "nowrap" } },
      "（読" + _vapOf(s) + "・" + (_vapAdjOf(s) > 0 ? "+" : "") + _vapAdjOf(s) + (_rnAdjOf(s) ? "・RN" + (_rnAdjOf(s) > 0 ? "+" : "") + _rnAdjOf(s) : "") + "）") : null,
    hasRn ? _elAlphaBreakdownNode(s, alpha) : null,
    // 応用αの根拠が「RN補正」の記録は値（＋内訳）の下に小バッジで明示 2026-08-02。RN加算(_elRnAdd)とは別概念＝
    // 加算そのものではなく「そのαにした理由がRN補正だった」ことを示す。色はRN内訳と同じ青系で系統を揃える。
    _elIsRnAdjReason(s) ? React.createElement("div", { title: "応用αの根拠＝" + _EL_RN_ADJ_REASON, style: { display: "inline-block", marginTop: 1, fontSize: 8, fontWeight: 700, color: "#1D4ED8", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 3, padding: "0 4px", lineHeight: 1.5 } }, _EL_RN_ADJ_REASON) : null,
    (s && s.lineCoexist === true) ? React.createElement("div", { title: "ライン併存（過去に設定・入力欄は廃止）", style: { display: "inline-block", marginTop: 1, fontSize: 8, fontWeight: 700, color: "#0F766E", background: "#F0FDFA", border: "1px solid #99F6E4", borderRadius: 3, padding: "0 4px", lineHeight: 1.5 } }, "併存") : null,   // 過去のライン併存〇の識別バッジ（欄は廃止・2026-07-16）
    // 2026-08-05 取引時の採用α値（tradeAlpha）をα値欄へ移設（旧: 実現損益欄の小さな「α13」チップ）。
    // 「計画したα」と「実際に建てたα」は同じ土俵の数字なので同じ欄に縦に並べる。表記は上の種別αと同じ2行方式。
    (s && s.tradeAlpha != null) ? React.createElement("div", {
      title: "取引時の採用α値＝実際にこのα値で建てた（上は計画側のα値）",
      style: { marginTop: 2, paddingTop: 2, borderTop: "1px dashed #e0ddd6" }
    },
      React.createElement("div", { style: { fontSize: 9, fontWeight: 700, color: "#0369A1" } }, "採用"),
      React.createElement("div", { style: { color: "#0369A1", fontWeight: 600, fontVariantNumeric: "tabular-nums" } }, s.tradeAlpha + "円")) : null);
}
// 各記録の分足(signal.minBar)を正規化して number配列 [1]/[5]/[1,5] で返す。旧形式の単一number(1 or 5)も配列1件として扱う。2026-06-24複数選択化。
function _minBarList(s) { if (!s || s.minBar == null) return []; var arr = Array.isArray(s.minBar) ? s.minBar : [s.minBar]; var out = []; for (var i = 0; i < arr.length; i++) { var n = Number(arr[i]); if ((n === 1 || n === 5) && out.indexOf(n) < 0) out.push(n); } out.sort(function(a, b) { return a - b; }); return out; }
// 各記録の分足を表の時間欄の下に出す小バッジ（「1分」=薄青／「5分」=薄緑の個別ピル・両方選択時は2つ並ぶ）。未設定はnull。2026-06-24に新規エントリー記録フォームへ再導入＝旧minBar欄。色分け2026-06-24→色入替2026-06-25(1分=青/5分=緑)。
// 2026-11-20 シグナル欄の分足の札：1分／5分／両分（両方＝紫の札1つ）。justify＝札の寄せ。
// 2026-11-22 シグナルの分足（signal.sigTf）を選んでいない記録は「分足不明」（灰色・ユーザー指示）＝詳細から自動で決めた札は出さない。
function _sigTfSet(s) { var m = s && s.sigTf; if (!m || typeof m !== "object") return false; for (var k in m) { if (m.hasOwnProperty(k) && m[k]) return true; } return false; }
function _minBarTfBadge(s, justify) { if (s && !_sigTfSet(s)) return React.createElement("div", { style: { display: "flex", justifyContent: "center", alignSelf: "stretch", marginTop: 2 } }, React.createElement("span", { title: "シグナルの分足を選んでいない記録（記録を開いてシグナルのチップを押すと選べます）", style: { display: "inline-block", padding: "1px 7px", fontSize: 10.5, fontWeight: 800, color: "#78716C", background: "#F5F5F4", border: "1px dashed #A8A29E", borderRadius: 4, lineHeight: 1.5, whiteSpace: "nowrap" } }, "分足不明"));
  var list = _minBarList(s); if (!list.length) return null; var _both = list.length > 1; var _n = list[0]; var _c = _both ? { color: "#6D28D9", background: "#F5F3FF", border: "1px solid #C4B5FD" } : (_n === 1) ? { color: "#1D4ED8", background: "#EFF6FF", border: "1px solid #93C5FD" } : { color: "#166534", background: "#F0FDF4", border: "1px solid #86EFAC" }; return React.createElement("div", { style: { display: "flex", justifyContent: "center", alignSelf: "stretch", marginTop: 2 } }, React.createElement("span", { style: { display: "inline-block", padding: "1px 7px", fontSize: 11, fontWeight: 800, color: _c.color, background: _c.background, border: _c.border, borderRadius: 4, lineHeight: 1.5, whiteSpace: "nowrap" } }, _both ? "両分" : _n + "分")); }
function _minBarBadge(s) { var list = _minBarList(s); if (!list.length) return null; var _mbStyle = function(_n) { var _c = (_n === 1) ? { color: "#1D4ED8", background: "#EFF6FF", border: "1px solid #93C5FD" } : { color: "#166534", background: "#F0FDF4", border: "1px solid #86EFAC" }; return { display: "inline-block", padding: "1px 7px", fontSize: 11, fontWeight: 800, color: _c.color, background: _c.background, border: _c.border, borderRadius: 4, lineHeight: 1.5, whiteSpace: "nowrap", textAlign: "center" }; }; return React.createElement("div", { style: { display: "flex", justifyContent: "center", gap: 3, marginTop: 2 } }, list.map(function(_n) { return React.createElement("span", { key: _n, style: _mbStyle(_n) }, _n + "分"); })); }
// === EP起算方式(scheme:2)のリゾルバ ===
// 新方式: OS1〜OS3の3本以内にα値到達した足=EP(エントリーポイント)。EPの次の足からH1/H2。
// 旧方式レコード(schemeなし)は各ヘルパーの従来ロジックで処理（互換レイヤー）。
function _epIsV2(s) { return !!(s && (s.scheme === 2 || s.scheme === 3)); }
// scheme:3 = OS1〜5固定欄方式（hold*/hold2*フィールド=常に4・5本目。ミラー同期なし）。scheme:2=旧ミラー同期方式。
function _epIsV3(s) { return !!(s && s.scheme === 3); }
// 記録固有の採用α（未設定は予想OS度のα）。
function _epOwnAlpha(s) { return (s && s.alphaVal != null && s.alphaVal !== "") ? Number(s.alphaVal) : _gradeAlpha(s && s.difficulty); }
// 足配列: [{h:高値(符号付き・↑=正), c:確定値(符号付き・↑=正), exp:α値到達期待度, role:"os1"〜"h2"}]
// 符号規約: OS系フィールドはsign"-"=↓負（osConfSign互換・無印/"+"=↑正）。hold系はsign"+"=↓負（holdHighSign互換・無印/"-"=↑正）。
function _epLegs(s) {
  var L = [];
  var _osn = function(v, sign) { if (v == null || v === "") return null; var n = Number(v); return isNaN(n) ? null : (sign === "-" ? -n : n); };
  var _hn = function(v, sign) { if (v == null || v === "") return null; var n = Number(v); return isNaN(n) ? null : (sign === "+" ? -n : n); };
  if (s.osVal != null && s.osVal !== "") L.push({ h: Number(s.osVal), c: _osn(s.osConfVal, s.osConfSign), exp: s.os1Exp || null, role: "os1" });
  if (s.os2High != null && s.os2High !== "") L.push({ h: _osn(s.os2High, s.os2HighSign), c: _osn(s.os2Conf, s.os2ConfSign), exp: s.os2Exp || null, role: "os2" });
  if (s.os3High != null && s.os3High !== "") L.push({ h: _osn(s.os3High, s.os3HighSign), c: _osn(s.os3Conf, s.os3ConfSign), exp: s.os3Exp || null, role: "os3" });   // os3Exp=OS3到達期待度（補強・EP=OS3記録の欠測を埋める）2026-07-03
  if (s.holdHighVal != null || s.holdWidth != null) L.push({ h: _hn(s.holdHighVal, s.holdHighSign), c: _hn(s.holdWidth, s.holdWidthSign), exp: null, role: "h1" });
  if (s.hold2HighVal != null || s.hold2Width != null) L.push({ h: _hn(s.hold2HighVal, s.hold2HighSign), c: _hn(s.hold2Width, s.hold2WidthSign), exp: null, role: "h2" });
  // ミラー足の除去（scheme:2のみ）: 旧フォームはEP位置に応じてHold欄をOS2/OS3欄と同期（同じ足の写し）して
  // 保存していたため、写し分のレグを除くと実在の足だけになる。写し構成は採用α（保存時のEP位置）で決まる:
  // EP=OS1→h1/h2はOS2/OS3の写し・EP=OS2→h1はOS3の写し・EP=OS3/E未達→写しなし。
  // 同期導入前のscheme:2記録はOS2/OS3欄が空のままhold欄に実データを持つため、
  // 「OS側のレグが存在し高値・確定値が完全一致する」写しだけを除去する（実データは残す）。
  // scheme:3はhold*/hold2*=常に4・5本目の固定欄（写しなし）なので除去不要。
  if (s.scheme === 2) {
    var _a0 = _epOwnAlpha(s);
    var _ep0 = -1;
    for (var _i0 = 0; _i0 < Math.min(3, L.length); _i0++) { if (L[_i0].h != null && L[_i0].h >= _a0) { _ep0 = _i0; break; } }
    var _legOf = function(role) { for (var _j0 = 0; _j0 < L.length; _j0++) { if (L[_j0].role === role) return L[_j0]; } return null; };
    var _dropIfDup = function(hRole, osRole) {
      var _hl = _legOf(hRole), _ol = _legOf(osRole);
      if (_hl && _ol && _hl.h === _ol.h && _hl.c === _ol.c) L = L.filter(function(o) { return o.role !== hRole; });
    };
    if (_ep0 >= 0) {
      var _r0 = L[_ep0].role;
      if (_r0 === "os1") { _dropIfDup("h1", "os2"); _dropIfDup("h2", "os3"); }
      else if (_r0 === "os2") { _dropIfDup("h1", "os3"); }
    }
  }
  return L;
}
// EP解決: 先頭3本以内で高値≥αとなる最初の足。{epIdx, ep, h1, h2, judge, legs}。
// judge: "ok"=E成立 / "x"=×宣言後の到達(見送り・参考扱い=集計上ノートレード) / "miss"=E未達。
//   ×宣言＝EPより手前のOSが×（xBefore）。EP足＝エントリーした足なのでEP-OS自身の×はありえない＝EP（OS1含む）は無条件算入。
// 役割はαから導出: αシミュでEP位置が動いてもh1/h2は配列位置で追従（不足足はnull）。
// EP到達の判定 2026-10-04（ユーザー決定「EPとOS値が同値の場合、そもそもエントリーできていないことにしたい」）。
//   足の高値 h が EP(alpha) を**上抜けた**ときだけ到達（h > alpha）。ちょうど同値＝指値に触れただけ＝未約定＝到達せず。
//   例外＝実エントリー済み(s.entered===true)で、αがその記録自身の採用α(_epOwnAlpha)のとき＝約定した証拠があるので同値でも到達（従来の指値同値の例外と同じ）。
//   ⚠️EP位置を数える箇所はここへ揃える（_epResolve／記録時EP位置 recEp の算出3か所）。旧式(非v2)の >= 判定は対象外。
// _EP_EQ_LOOSE＝「もし同値でも約定していたら」の仮想計算用の一時フラグ（_elFillEqLoose の中だけtrue）。指値同値の件数・仮想損益の表示専用。
var _EP_EQ_LOOSE = false;
function _elFillEqLoose(fn) { var _prev = _EP_EQ_LOOSE; _EP_EQ_LOOSE = true; try { return fn(); } finally { _EP_EQ_LOOSE = _prev; } }
function _epHit(s, h, alpha) {
  if (h == null || alpha == null) return false;
  var H = Number(h), A = Number(alpha);
  if (isNaN(H) || isNaN(A)) return false;
  if (H > A) return true;
  if (H < A) return false;
  return _EP_EQ_LOOSE || !!(s && s.entered === true && s.eqFill !== false && (A === _epOwnAlpha(s) || s._eqOwn2 === true));   // 2026-11-26 eqFill===false＝実エントリーでも同値では約定しなかった（記録フォームで選ぶ）・2026-12-07 確度Dの②（_elSplitDef の sC・_eqOwn2＝記録の採用αで分けたとき）も同値の例外を効かせる
}
// 2026-12-07 直上VAP（指値）に届いたか。高値が直上VAPを上抜けたときだけ・同値は実エントリー「あり」（同値で約定した）で記録の採用αのときだけ（_epHit と同じ規約・ユーザー指摘「EP②で指値同値が合計に含まれている」）。
function _epTopHit(s, h, tp, alpha) {
  if (h == null || tp == null) return false;
  var H = Number(h), T = Number(tp);
  if (isNaN(H) || isNaN(T)) return false;
  if (H > T) return true;
  if (H < T) return false;
  return _EP_EQ_LOOSE || !!(s && s.entered === true && s.eqFill !== false && alpha != null && Number(alpha) === _epOwnAlpha(s));
}
// ===== 確定待ちエントリー（旧「5分足確定足」2026-10-17 → 2026-10-19 改称・手動のみ）=====
// 記録フォームの「確定待ち」チェック。α値に届いた最初の足がOS足の確定を待つべき足なら（手動で付ける・理由は signal.ceReasons[]）、
//   その足の確定値(終値)でエントリーしたことにする。終値がα以下（＝α値より安く売る・同値も）ならその足では入らず、次の足からは通常どおり（αを上抜けたらα値で約定）。
// 保存: signal.ceOn(true/false＝チェック欄の値)・signal.ceIdx(チェック欄が指していた足0..2)。**ceOnがbooleanの記録＝導入後の記録**だけが対象（旧記録は一切変わらない）。
// 足kが確定待ちか: k===ceIdx かつ ceOn===true のときだけ（2026-10-19 時刻ルールは廃止）。
// 損益: 約定値＝終値・損切りライン＝終値＋損切り値・接触はEP足の次の足から。計算は _epCeView（約定値を基準に足をずらした仮の記録）で既存の正本関数に通す。
function _epCeOn(s) { return !!(s && !s._ceV && typeof s.ceOn === "boolean"); }
// 2026-10-19 「確定待ち」へ改称・手動化（ユーザー決定）: 時刻ルール（分の1の位が4/9）は廃止＝チェック欄で付けた足（ceIdx）だけが確定待ち。
//   α試算でα値に届く足が動いても、その足がceIdxでなければα値約定（記録そのものの金額は従来どおり）。
function _epCeBar(s, k) { return s.ceIdx === k && s.ceOn === true; }
// 直上VAP 2026-10-28（ユーザー要望「確定待ちor直上VAP」）: 確定待ちの足で、確定を待つ間に株価が直上VAP（signal.ceTopPx＝株価）まで上がったら、
//   その時点で直上VAPの値で即エントリーした扱い（確定を待たない）。届かなければ従来どおり終値エントリー（終値がα以下なら入らず、次の足からα値で約定）。
//   損切りライン＝直上VAP＋損切り値・接触は次の足から（終値エントリーと同じ）。計算は水準線比なので水準線値(levelPrice)が要る＝無ければ使わない。
//   直上VAPがα以下（αを試算で動かした場合など）は使わない。
// 2026-11-24 直上VAPのVAP補正は EP①の例外（基準ラインが大RN・中RN×VAP0円）に引きずられない（ユーザー指摘「①はRNなので補正なし・②は入る」）:
//   ①が例外の記録は補正値が0円で保存されているので、②には設定の補正値（custom.vapAdj・既定−1）を当てる。例外でなければ記録の補正値。
//   直上VAPの株価そのものが50円単位ちょうど（大RN・中RN）ならマイナス補正なし。実エントリーも含む（ユーザー選択）。
//   設定値は App のレンダー時に _SN_VAP_ADJ_SET へ写す（app-08・_elAmtStocksSet の直後）。
var _SN_VAP_ADJ_SET = null;
function _ceTopVapAdj(baseAdj, exempt1, topPx) {
  var a = exempt1 ? (_SN_VAP_ADJ_SET != null ? _SN_VAP_ADJ_SET : _VAP_ADJ_DEF) : (Number(baseAdj) || 0);
  return _vapAdjEff(a, _vapLvBigRn(topPx));
}
// 2026-11-26 分割（B・D・F）の EP② の補正は EP② ごと（ユーザー指示）：signal.ep2VapAdj＝EP②のVAP補正（無ければ従来の自動＝_ceTopVapAdj）・signal.ep2RnAdj＝EP②のRN補正（無ければ0）。
//   EP② の株価＝B・F は直上VAP（ceTopPx）・D は直上VAP②（ce2TopPx）。D の直上VAP①は従来どおり自動。
function _ep2RnOf(s) { return (s && s.ep2RnAdj != null && s.ep2RnAdj !== "" && !isNaN(Number(s.ep2RnAdj))) ? Number(s.ep2RnAdj) : 0; }
function _ep2VapAdjOf(s, p) {
  if (_vapOf(s) == null) return 0;
  if (s.ep2VapAdj != null && s.ep2VapAdj !== "" && !isNaN(Number(s.ep2VapAdj))) return Number(s.ep2VapAdj);
  return _ceTopVapAdj(_vapAdjOf(s), _vapAdjExemptSig(s), p);
}
function _epTopRelEp2(s, px) {
  if (!s || px == null || px === "" || s.levelPrice == null || s.levelPrice === "") return null;
  var p = Number(px), lv = Number(s.levelPrice);
  return (isNaN(p) || isNaN(lv)) ? null : Math.round((p - lv + _ep2VapAdjOf(s, p) + _ep2RnOf(s)) * 100) / 100;
}
function _epCeTopRel(s) {
  if (!s || s.ceTopPx == null || s.ceTopPx === "" || s.levelPrice == null || s.levelPrice === "") return null;
  if (_kdBLike(s.kakudo)) return _epTopRelEp2(s, s.ceTopPx);   // B・F の直上VAP＝EP②
  var p = Number(s.ceTopPx), lv = Number(s.levelPrice);
  var adj = (_vapOf(s) != null) ? _ceTopVapAdj(_vapAdjOf(s), _vapAdjExemptSig(s), p) : 0;   // 2026-11-20v 直上VAPにもVAP補正を当てる（ユーザー指示・RN補正は当てない）・2026-11-24 ①の例外とは別に判定
  return (isNaN(p) || isNaN(lv)) ? null : Math.round((p - lv + adj) * 100) / 100;
}
// 確度D の②（さらに上の直上VAP＝signal.ce2TopPx・株価）の 基準ライン比。直上VAPと同じくVAP補正を当てる（RN補正は当てない）2026-11-22
function _epCe2Rel(s) {   // 2026-11-24 直上VAP②（株価指定）で使う。VAP補正は直上VAP①と同じ（_ceTopVapAdj）
  if (!s || s.ce2TopPx == null || s.ce2TopPx === "") return null;
  return _epTopRelEp2(s, s.ce2TopPx);   // 2026-11-26 EP②の補正（ep2VapAdj/ep2RnAdj）
}
// 2026-11-22b 確度D の②＝「EP①の約定値より〇円上」（signal.ce2Off・円・ユーザー指示「EP①が確定待ちなのでEP①の数値は分からない」）。初期値＝設定 custom.ce2OffDef（既定10円）。
function _ce2OffClamp(v) { v = Number(v); if (isNaN(v) || v <= 0) return 10; return Math.round(v * 10) / 10; }
function _ce2OffDef(data) { var v = data && data.custom ? data.custom.ce2OffDef : null; return (v == null || v === "") ? 10 : _ce2OffClamp(v); }
// 2026-11-24 確度Dの②の方式：signal.ce2TopPx（株価）があれば「直上VAP②」、無ければ「EP①の約定値＋〇円」（ce2Off）。保存はどちらか一方だけ。
function _ce2IsTop(s) { return !!(s && s.ce2TopPx != null && s.ce2TopPx !== "" && !isNaN(Number(s.ce2TopPx))); }
function _ce2OffOf(s) { return (s && s.ce2Off != null && s.ce2Off !== "" && !isNaN(Number(s.ce2Off)) && Number(s.ce2Off) > 0) ? Number(s.ce2Off) : null; }
// 2026-11-30 確定待ちで入るときは「次の足の始値」で約定（ユーザー指示）。始値は記録の legOpen＝{t:OS1の時刻, o:[OS1〜OS5の始値（株価）]}（CAの1分足から・_legOpenFromCa）。
//   基準ライン比で返す。時刻が変わった記録・未取得は null＝従来どおり確定足の終値で約定。k＝足の番号（0=OS1〜4=OS5）。
var _EP_LEG_K = { os1: 0, os2: 1, os3: 2, h1: 3, h2: 4 };
function _epLegOpen(s, k) {
  var lo = s && s.legOpen;
  if (!lo || !Array.isArray(lo.o) || _snlTm(lo.t) == null || _snlTm(lo.t) !== _snlTm(s.time) || s.levelPrice == null || s.levelPrice === "") return null;
  var v = lo.o[k], lv = Number(s.levelPrice);
  if (v == null || v === "" || isNaN(Number(v)) || isNaN(lv)) return null;
  return Math.round((Number(v) - lv) * 100) / 100;
}
// CAの1分足（_snlLoad の結果）から OS1〜OS5 の始値を拾う。1本も無ければ null。
function _legOpenFromCa(ca, time) {
  var b1 = _snlBars(ca, "1"), m = _snlTm(time);
  if (m == null || !b1.length) return null;
  var o = [], any = false;
  for (var k = 0; k < 5; k++) { var i = _snlIdxAt(b1, _snlHm(m + k), "1"), v = (i >= 0 && b1[i].o != null && !isNaN(Number(b1[i].o))) ? Number(b1[i].o) : null; if (v != null) any = true; o.push(v); }
  return any ? { t: _snlHm(m), o: o } : null;
}
// 過去の記録の始値を CA から埋める 2026-11-30（ユーザー選択「過去も全部変える」）。確定待ちを付けた記録で legOpen が無い（または時刻が変わった）ものを日ごとに順に読む。
//   CAが無い日・読めなかった日はこの起動中は読み直さない（_legOpenTried）＝その記録は従来どおり確定足の終値で約定。保存はまとめて（20日ごと＋最後）。app-08 が同期の後に呼ぶ。
var _legOpenTried = {}, _legOpenBusy = false;
function _legOpenNeed(s) { return !!(s && s.ceOn === true && _snlTm(s.time) != null && s.levelPrice != null && s.levelPrice !== "" && !(s.legOpen && _snlTm(s.legOpen.t) === _snlTm(s.time))); }
function _legOpenKey(ck, s) { return ck + "|" + (s.id || "") + "|" + _snlTm(s.time); }
function _legOpenFill(getData, save, custom) {
  if (_legOpenBusy) return;
  var cfg = (typeof cfLoad === "function") ? cfLoad() : null, d = getData();
  if (!cfg || !cfg.fbUrl || !d || !d.charts) return;
  var todo = [];
  Object.keys(d.charts).forEach(function(ck) {
    var i = ck.lastIndexOf("_"); if (i < 0) return;
    var st = ck.slice(0, i), dt = ck.slice(i + 1), c = d.charts[ck];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || !c || !Array.isArray(c.signals)) return;
    if (c.signals.some(function(sg) { return _legOpenNeed(sg) && !_legOpenTried[_legOpenKey(ck, sg)]; })) todo.push([ck, st, dt]);
  });
  if (!todo.length) return;
  _legOpenBusy = true;
  var got = {}, nGot = 0;
  var flush = function() {
    if (!nGot) return;
    var g = got; got = {}; nGot = 0;
    save(function(prev) {
      var ch = null;
      Object.keys(g).forEach(function(ck) {
        var c = (prev.charts || {})[ck]; if (!c || !Array.isArray(c.signals)) return;
        var hit = false, ns = c.signals.map(function(sg) { if (!_legOpenNeed(sg)) return sg; var lo = _legOpenFromCa(g[ck], sg.time); if (!lo) return sg; hit = true; return Object.assign({}, sg, { legOpen: lo }); });
        if (!hit) return;
        if (!ch) ch = Object.assign({}, prev.charts);
        ch[ck] = Object.assign({}, c, { signals: ns });
      });
      return ch ? Object.assign({}, prev, { charts: ch }) : prev;
    });
  };
  var step = function(n) {
    if (n >= todo.length) { flush(); _legOpenBusy = false; return; }
    var ck = todo[n][0], st = todo[n][1], dt = todo[n][2], c0 = (getData().charts || {})[ck];
    ((c0 && c0.signals) || []).forEach(function(sg) { if (_legOpenNeed(sg)) _legOpenTried[_legOpenKey(ck, sg)] = 1; });
    var info = _caGetStockInfo(st, custom);
    var p = (!info.caTicker && !info.code) ? Promise.resolve(null) : _caFetchMeta(cfg, false).then(function(meta) {
      var cur = _caFilterByStockDate(meta, info.caTicker, dt, info.code)[0];
      return cur ? _caFetchDraftData(cfg, cur.id) : null;
    });
    p.then(function(dd) {
      var b1 = dd && dd.analysisData && dd.analysisData.bars_1m;
      if (Array.isArray(b1) && b1.length) { got[ck] = { st: "ok", b1: b1 }; nGot++; if (nGot >= 20) flush(); }
    }, function() {}).then(function() { setTimeout(function() { step(n + 1); }, 30); });
  };
  step(0);
}
// 確定足iの次の足の始値（基準ライン比）と足の番号。無ければ null。
function _epNxOpenAt(s, legs, i) {
  var nl = legs[i + 1]; if (!nl) return null;
  var k = _EP_LEG_K[nl.role]; if (k == null) return null;
  var o = _epLegOpen(s, k);
  return o == null ? null : { idx: i + 1, px: o };
}
function _epResolve(s, alpha) {
  if (!_epIsV2(s) || alpha == null) return null;
  var legs = _epLegs(s);
  if (!legs.length) return null;
  var epIdx = -1, px = alpha, ce = false, top = false, skipIdx = -1, _ceOk = _epCeOn(s), _ceSeen = false;
  // 確度D の②（_elSplitDef が作る仮の記録・_epFrom＝①のEP足）2026-11-22：①が入った足から、①を持っている間（次足期待度○△）だけ指値を待つ。OS5まで。
  var _from = (s._epFrom != null) ? s._epFrom : 0, _to = (s._epFrom != null) ? legs.length : Math.min(3, legs.length);
  if (s._ceV && s._epTo != null) _to = Math.min(legs.length, Math.max(_to, s._epTo));   // 2026-11-30 次の足の始値で入った仮の記録（EP足がOS4になることがある）
  var nx = false, ceBar = -1;   // nx＝確定待ちで「次の足の始値」で入った・ceBar＝確定を待った足
  if (_ceOk && s.ceOn === true && s._epFrom == null && _snCloseEp(s)) {   // 2026-11-25 確定浮き足残り＝OS1の確定を待って必ず終値で入る（直上VAP・α判定なし）
    epIdx = 0; ce = true; px = (legs[0].c != null) ? Number(legs[0].c) : Number(alpha); _to = _from;
    var _no0 = _epNxOpenAt(s, legs, 0); if (_no0) { ceBar = 0; epIdx = _no0.idx; px = _no0.px; nx = true; }   // 2026-11-30 次の足の始値で約定
  }
  for (var i = _from; i < _to; i++) {
    if (s._epFrom != null && i > (s._epHold0 != null ? s._epHold0 : _from)) { var _hx = _epNextExpAt(s, i - 1); if (_hx !== "○" && _hx !== "△") break; }   // ①を持っている間だけ
    if (_epHit(s, legs[i].h, alpha)) {
      // 2026-11-26 旧フォームは同値（高値＝α）を届いた扱いにして確定待ちの足（ceIdx）を手前の同値の足で保存していた。その足が同値で届いていなければ、実際に最初に届いたこの足を確定待ちの足として扱う（ユーザー指摘）
      var _ceShift = !_ceSeen && s.ceOn === true && s.ceIdx != null && s.ceIdx < i && legs[s.ceIdx] && legs[s.ceIdx].h != null && Number(legs[s.ceIdx].h) === Number(alpha) && !_epHit(s, legs[s.ceIdx].h, alpha);
      _ceSeen = true;
      if (_ceOk && (_epCeBar(s, i) || _ceShift)) {
        var _tp = _epCeTopRel(s);
        if (_tp != null && _tp > Number(alpha) && _epTopHit(s, legs[i].h, _tp, alpha)) { ce = true; top = true; px = _tp; epIdx = i; break; }   // 直上VAPに届いた＝即エントリー
        var _cc = legs[i].c;
        if (_cc != null && !(Number(_cc) > Number(alpha))) { skipIdx = i; if ((s.kakudo === "B" || s.kakudo === "F") && s._epFrom == null) _to = Math.min(_to, i + 2); continue; }   // 確定足の終値がα以下＝その足では入らない。2026-11-24 確度BのEP②は次の足1本だけα値で待ち、届かなければ未達（ユーザー指示・C・Dの①は従来どおりOS3まで）
        if (_cc != null) { ce = true; px = Number(_cc); var _noI = _epNxOpenAt(s, legs, i); if (_noI) { ceBar = i; epIdx = _noI.idx; px = _noI.px; nx = true; break; } }   // 終値未入力は従来どおりα値で約定（保存時は必須）。2026-11-30 次の足の始値が分かればその足で始値約定
      }
      epIdx = i; break;
    }
  }
  if (epIdx < 0) return { epIdx: -1, ep: null, h1: null, h2: null, judge: "miss", legs: legs, px: null, ce: false, top: false, skipIdx: skipIdx, nx: false, ceBar: -1 };
  // 2026-08-05r ×宣言の判定を次足期待度の正本(_epNextExpAt)へ統一（ユーザー報告のバグ修正）。
  //   旧: legs[j].exp（＝レガシーの os1Exp/os2Exp）だけを見ていた。ところが os1Exp/os2Exp は保存時に
  //   「保存時点のEP位置」でゲートされる（_useOs2/_useOs3・app-05のフォーム保存）ため、保存時EPがOS1/OS2だと
  //   手前足の×は nextExpN にしか残らない。その後αが変わってEPが後ろへ動くと、EPより手前になった×を
  //   _epResolve だけが見落とし、**フォームは「E：×（見送り）」・集計は「E成立」**という食い違いが起きていた。
  //   _epNextExpAt は ①nextExp(j+1) ②レガシー導出（待ち足は legs[j].exp）の順で読むので、
  //   nextExpN を持たない旧記録は従来と完全に同じ値になる＝後方互換。
  var xBefore = false;
  for (var j = 0; j < (nx ? ceBar : epIdx); j++) { if (_epNextExpAt(s, j) === "×") xBefore = true; }   // 次の足の始値で入ったときは確定を待った足より前だけ（従来と同じ範囲）
  return { epIdx: epIdx, ep: legs[epIdx], h1: legs[epIdx + 1] || null, h2: legs[epIdx + 2] || null, judge: xBefore ? "x" : "ok", legs: legs, px: px, ce: ce, top: top, skipIdx: skipIdx, nx: nx, ceBar: ceBar };
}
// 確定足エントリーの仮の記録（損益・損切りの正本関数に渡す用）。約定値(終値)とαの差dだけEP足以降の足を下げる＝(α−終値')=(約定値−終値)・(高値'−α)=(高値−約定値)。
//   EP足の高値はα+0.01（到達はするが損切りに触れない＝接触は次の足から）・入らなかった確定足の高値はα−0.01（到達しない）。
//   ceOn を外した記録なので二重に変換されない（_ceV）。表示用の値（OS高値・決済値など）は元の記録 s から取ること。
var _EP_CE_CACHE = (typeof WeakMap !== "undefined") ? new WeakMap() : null;
function _epCeWriteLeg(v, lg) {
  var h = lg.h, c = lg.c;
  var pos = function(x) { return x == null ? null : Math.abs(x); };
  if (lg.role === "os1") { v.osVal = h; v.osConfVal = pos(c); v.osConfSign = c == null ? null : (c < 0 ? "-" : "+"); }
  else if (lg.role === "os2" || lg.role === "os3") {
    var k = lg.role;
    v[k + "High"] = pos(h); v[k + "HighSign"] = h == null ? null : (h < 0 ? "-" : "+");
    v[k + "Conf"] = pos(c); v[k + "ConfSign"] = c == null ? null : (c < 0 ? "-" : "+");
  }
  else if (lg.role === "h1" || lg.role === "h2") {
    var p = lg.role === "h1" ? "hold" : "hold2";
    v[p + "HighVal"] = pos(h); v[p + "HighSign"] = h == null ? null : (h < 0 ? "+" : "-");
    v[p + "Width"] = pos(c); v[p + "WidthSign"] = c == null ? null : (c < 0 ? "+" : "-");
  }
}
function _epCeView(s, alpha) {
  if (!_epCeOn(s) || alpha == null || !_epIsV2(s)) return s;
  var A = Number(alpha);
  if (isNaN(A)) return s;
  var key = (_EP_EQ_LOOSE ? "L" : "") + A;
  var m = _EP_CE_CACHE ? _EP_CE_CACHE.get(s) : null;
  if (m && Object.prototype.hasOwnProperty.call(m, key)) return m[key];
  var r = _epResolve(s, A), v = s;
  if (r && (r.ce || r.skipIdx >= 0)) {
    var d = r.ce ? (r.px - A) : 0;
    v = Object.assign({}, s, { _ceV: true, _ceD: d, _epTo: r.nx ? r.epIdx + 1 : null });
    r.legs.forEach(function(lg, i) {
      var h = lg.h, c = lg.c;
      if (i === r.skipIdx || (r.nx && i === r.ceBar)) h = A - 0.01;   // 確定を待った足は入らない（次の足の始値で入る）
      else if (r.ce && i >= r.epIdx) {
        if (h != null) h = h - d;
        if (c != null) c = c - d;
        if (i === r.epIdx) h = A + 0.01;
      }
      _epCeWriteLeg(v, { h: h, c: c, role: lg.role });
    });
  }
  if (_EP_CE_CACHE) { if (!m) { m = {}; _EP_CE_CACHE.set(s, m); } m[key] = v; }
  return v;
}
// 足absIdxが損切りラインに触れたか（確定足エントリー対応・期待度○で持ち続ける stopHold も考慮）。表示系の関数の中の接触判定用。
function _epStopTouch(s, alpha, absIdx, cut) {
  var lg = _epLegs(_epCeView(s, alpha))[absIdx];
  return !!(lg && lg.h != null && (lg.h - alpha) >= cut && !_elStopHold(s, absIdx));
}
// OS1の時刻＋k分（"HH:MM"）。時刻なしはnull。
// OS足kが5分足の確定足（1分足の時刻の分の1の位が4か9）か 2026-10-26。記録フォームのOS欄の目印専用（計算・確定待ちには使わない）。
//   時刻＝OS1の1分足の時刻＋k分（分足の設定に関係なく常に1分ずつ・ユーザー決定）。時刻なしはfalse。
function _epIs5mConf(time, k) {
  var m = /^(\d{1,2}):(\d{2})/.exec(time || "");
  if (!m) return false;
  return ((Number(m[2]) + (k || 0)) % 5) === 4;
}
function _epCeTimeAt(time, k) {
  var m = /^(\d{1,2}):(\d{2})/.exec(time || "");
  if (!m) return null;
  var t = Number(m[1]) * 60 + Number(m[2]) + (k || 0);
  return String(Math.floor(t / 60) % 24).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}
// 確定足エントリーが効いた記録の情報（このαで終値約定 or 確定足で入らなかった）。効いていなければnull。
//   diff＝想定損益（_elHoldFinalParts.main）の「確定足エントリー − α値約定（チェックなし）」。入らなかった側は0円として比べる。
function _elCeInfo(s, alpha, cutLine) {
  if (!_epCeOn(s) || alpha == null) return null;
  var r = _epResolve(s, alpha);
  if (!r || (!r.ce && r.skipIdx < 0)) return null;
  var base = Object.assign({}, s, { ceOn: undefined });
  var a = _elHoldFinalParts(s, alpha, cutLine).main, b = _elHoldFinalParts(base, alpha, cutLine).main;
  return { ce: r.ce, top: !!r.top, nx: !!r.nx, ceBar: r.ceBar, skipIdx: r.skipIdx, epIdx: r.epIdx, px: r.ce ? r.px : null, diff: (a || 0) - (b || 0) };
}
// ===== ⏳ 確定待ち（反実仮想）2026-11-12（2026-11-12b 画面は「5分確定待ち」＝エントリー足が5分確定足の記録だけ・絞りは app-06 _ElAllCeSection）=====
// ユーザー要望「すべてエントリー足で確定待ちしたら、EPより高いところで確定した数・確率と損益比較」。仕様はユーザー決定（選択肢）:
//   ・エントリー足＝α値に最初に届いた足（OS1〜3・確定待ちを外した判定）。その足に確定待ちを付けた仮の記録を、今の確定待ちと同じ計算（_epCeView）に通す
//     ＝終値＞EPなら終値で約定（損切りラインも約定値に合わせて上へ）／終値≦EPならその足では入らず、次の足でα値に届けばα値で約定・OS3まで届かなければ未達。
//   ・直上VAPは加味しない（仮の記録は ceTopPx を消す）。すでに確定待ちを付けた記録は両側とも記録のまま（差額0・直上VAP約定もそのまま）。
//   ・終値が未入力ならCAの1分足の終値で補う（記録には書き込まない・読み込みはボタンを押したときだけ＝_allCeCaFetch）。
// 返り値: {skip:"noep"|"x"|"noconf"|"noamt"} か {k0, c(終値・水準線比), src("rec"/"ca"), up(終値＞EP), kind("up"/"later"/"miss"), already, five(5分確定足), cur, alt, diff, gain(①入値の改善), d2(②降り方の変化)}。
//   diff＝alt−cur。up かつ !already のとき diff＝gain＋d2。up でない記録の diff は「入らなかった分（③）」。
var _ALLCE_LS = "sn_allce_ca_v1";
var _allCeCaMem = null, _allCeCaNone = {};
function _allCeCaStore() {
  if (_allCeCaMem) return _allCeCaMem;
  try { _allCeCaMem = JSON.parse(localStorage.getItem(_ALLCE_LS) || "{}") || {}; } catch (e) { _allCeCaMem = {}; }
  return _allCeCaMem;
}
function _allCeCaSave() { try { localStorage.setItem(_ALLCE_LS, JSON.stringify(_allCeCaMem || {})); } catch (e) {} }
// CAから読んだ終値（株価そのもの）を水準線比の整数にして返す。無ければnull。
function _allCeCaRel(s, stock, date, k) {
  if (!s || s.levelPrice == null || s.levelPrice === "") return null;
  var d = _allCeCaStore()[stock + "|" + date]; if (!d) return null;
  var t = _epCeTimeAt(s.time, k), v = t ? d[t] : null, lv = Number(s.levelPrice);
  if (v == null || isNaN(Number(v)) || isNaN(lv)) return null;
  return Math.round(Number(v) - lv);
}
function _allCeCaHas(stock, date) { return !!_allCeCaStore()[stock + "|" + date]; }
// 1日ぶんのCA 1分足を読み、指定時刻の終値だけ端末に保存する（times＝"HH:MM"の配列）。{st:"ok"|"none"|"err", msg}
function _allCeCaFetch(stock, date, times, custom) {
  var cfg = (typeof cfLoad === "function") ? cfLoad() : null;
  if (!cfg || !cfg.fbUrl) return Promise.resolve({ st: "none", msg: "Firebase未設定" });
  var info = _caGetStockInfo(stock, custom);
  if (!info.caTicker && !info.code) return Promise.resolve({ st: "none", msg: "CAの銘柄コード未設定" });
  return _caFetchMeta(cfg, false).then(function(meta) {
    var cur = _caFilterByStockDate(meta, info.caTicker, date, info.code)[0];
    if (!cur) return { st: "none", msg: "CAチャートなし" };
    return _caFetchDraftData(cfg, cur.id).then(function(dd) {
      var b1 = dd && dd.analysisData && dd.analysisData.bars_1m;
      if (!Array.isArray(b1) || !b1.length) return { st: "none", msg: "CAに足データなし" };
      var o = {};
      (times || []).forEach(function(t) {
        var m = _snlTm(t); if (m == null) return;
        for (var i = 0; i < b1.length; i++) { if (_snlTm(b1[i].t) === m) { if (b1[i].c != null) o[t] = b1[i].c; break; } }
      });
      var st = _allCeCaStore(), key = stock + "|" + date;
      st[key] = Object.assign({}, st[key] || {}, o);
      _allCeCaSave();
      return { st: "ok" };
    });
  })["catch"](function(e) { return { st: "err", msg: String((e && e.message) || e) }; });
}
// ===== 🕯 寄り足（寄り足ラインの分析用）2026-11-12 ユーザー要望「寄り足が陰線・陽線それぞれの分析」「確定待ちしたほうがいいか」 =====
// 寄り足＝9:00 の1分足と 9:00 の5分足（両方・ユーザー決定）。陰陽は CA の足の始値・終値で判定（記録には持たない＝ボタンで読んで端末に保存）。
// _yoriStore()[stock|date] = { o1, c1, o5, c5 }（無い値は null）。CAに無い日は _yoriNone に印（このセッションだけ）。
var _YORI_LS = "sn_yori_ca_v1";
var _yoriMem = null, _yoriNone = {};
function _yoriStore() {
  if (_yoriMem) return _yoriMem;
  try { _yoriMem = JSON.parse(localStorage.getItem(_YORI_LS) || "{}") || {}; } catch (e) { _yoriMem = {}; }
  return _yoriMem;
}
function _yoriSave() { try { localStorage.setItem(_YORI_LS, JSON.stringify(_yoriMem || {})); } catch (e) {} }
function _yoriGet(stock, date) { return _yoriStore()[stock + "|" + date] || null; }
// "up"＝陽線・"down"＝陰線・"doji"＝同時線（始値＝終値）・null＝不明
function _yoriKind(y, tf) {
  if (!y) return null;
  var o = tf === "5" ? y.o5 : y.o1, c = tf === "5" ? y.c5 : y.c1;
  if (o == null || c == null || isNaN(Number(o)) || isNaN(Number(c))) return null;
  o = Number(o); c = Number(c);
  return c > o ? "up" : c < o ? "down" : "doji";
}
// 1日ぶんのCAを読み、寄り足（9:00の1分足・5分足）の始値・終値を保存。times（"HH:MM"）を渡すとその1分足の終値も確定待ち用（_allCeCa）に保存。
function _yoriCaFetch(stock, date, times, custom) {
  var cfg = (typeof cfLoad === "function") ? cfLoad() : null;
  if (!cfg || !cfg.fbUrl) return Promise.resolve({ st: "none", msg: "Firebase未設定" });
  var info = _caGetStockInfo(stock, custom);
  if (!info.caTicker && !info.code) return Promise.resolve({ st: "none", msg: "CAの銘柄コード未設定" });
  return _caFetchMeta(cfg, false).then(function(meta) {
    var cur = _caFilterByStockDate(meta, info.caTicker, date, info.code)[0];
    if (!cur) return { st: "none", msg: "CAチャートなし" };
    return _caFetchDraftData(cfg, cur.id).then(function(dd) {
      var ad = dd && dd.analysisData, b1 = ad && ad.bars_1m, b5 = ad && ad.bars_5m;
      if (!Array.isArray(b1) || !b1.length) return { st: "none", msg: "CAに足データなし" };
      var at = function(bars, m) { if (!Array.isArray(bars)) return null; for (var i = 0; i < bars.length; i++) if (_snlTm(bars[i].t) === m) return bars[i]; return null; };
      var y1 = at(b1, 540), y5 = at(b5, 540);
      var ys = _yoriStore(), key = stock + "|" + date;
      ys[key] = { o1: y1 ? y1.o : null, c1: y1 ? y1.c : null, o5: y5 ? y5.o : null, c5: y5 ? y5.c : null };
      _yoriSave();
      if (times && times.length) {
        var o = {};
        times.forEach(function(t) { var m = _snlTm(t); if (m == null) return; var b = at(b1, m); if (b && b.c != null) o[t] = b.c; });
        var st = _allCeCaStore();
        st[key] = Object.assign({}, st[key] || {}, o);
        _allCeCaSave();
      }
      return { st: "ok" };
    });
  })["catch"](function(e) { return { st: "err", msg: String((e && e.message) || e) }; });
}
// ===== 🔍 確定待ちが効く場面 2026-11-16（ユーザー要望「確定待ちしたほうがいいシチュエーションを分析して・OSの前足・OS足の形など」）=====
// 場面の判定に使う1分足（エントリー足と、その前の3本・OS1の前足）の始値/高値/安値/終値を CA から読み、端末に保存する（記録には書き込まない）。
// _ceSitStore()[stock|date] = { "HH:MM": [o, h, l, c] }。ついでにエントリー足の終値(_allCeCa)と寄り足(_yori)も埋める。
var _CESIT_LS = "sn_cesit_ca_v1";
var _ceSitMem = null, _ceSitNone = {};
function _ceSitStore() {
  if (_ceSitMem) return _ceSitMem;
  try { _ceSitMem = JSON.parse(localStorage.getItem(_CESIT_LS) || "{}") || {}; } catch (e) { _ceSitMem = {}; }
  return _ceSitMem;
}
function _ceSitSave() { try { localStorage.setItem(_CESIT_LS, JSON.stringify(_ceSitMem || {})); } catch (e) {} }
function _ceSitGet(stock, date) { return _ceSitStore()[stock + "|" + date] || null; }
// 1本の足 {o,h,l,c}（無ければnull）
function _ceSitBar(stock, date, t) {
  var d = _ceSitGet(stock, date), v = (d && t) ? d[t] : null;
  if (!v || v.length < 4) return null;
  var o = { o: Number(v[0]), h: Number(v[1]), l: Number(v[2]), c: Number(v[3]) };
  return (isNaN(o.o) || isNaN(o.h) || isNaN(o.l) || isNaN(o.c)) ? null : o;
}
function _ceSitCaFetch(stock, date, times, closeTimes, custom) {
  var cfg = (typeof cfLoad === "function") ? cfLoad() : null;
  if (!cfg || !cfg.fbUrl) return Promise.resolve({ st: "none", msg: "Firebase未設定" });
  var info = _caGetStockInfo(stock, custom);
  if (!info.caTicker && !info.code) return Promise.resolve({ st: "none", msg: "CAの銘柄コード未設定" });
  return _caFetchMeta(cfg, false).then(function(meta) {
    var cur = _caFilterByStockDate(meta, info.caTicker, date, info.code)[0];
    if (!cur) return { st: "none", msg: "CAチャートなし" };
    return _caFetchDraftData(cfg, cur.id).then(function(dd) {
      var ad = dd && dd.analysisData, b1 = ad && ad.bars_1m, b5 = ad && ad.bars_5m;
      if (!Array.isArray(b1) || !b1.length) return { st: "none", msg: "CAに足データなし" };
      var at = function(bars, m) { if (!Array.isArray(bars)) return null; for (var i = 0; i < bars.length; i++) if (_snlTm(bars[i].t) === m) return bars[i]; return null; };
      var key = stock + "|" + date, st = _ceSitStore(), o = Object.assign({}, st[key] || {});
      (times || []).forEach(function(t) { var m = _snlTm(t); if (m == null) return; var b = at(b1, m); if (b && b.o != null && b.h != null && b.l != null && b.c != null) o[t] = [b.o, b.h, b.l, b.c]; });
      o._ok = 1;
      st[key] = o; _ceSitSave();
      if (closeTimes && closeTimes.length) {
        var cc = {};
        closeTimes.forEach(function(t) { var m = _snlTm(t); if (m == null) return; var b = at(b1, m); if (b && b.c != null) cc[t] = b.c; });
        var cs = _allCeCaStore(); cs[key] = Object.assign({}, cs[key] || {}, cc); _allCeCaSave();
      }
      if (!_yoriGet(stock, date)) {
        var y1 = at(b1, 540), y5 = at(b5, 540), ys = _yoriStore();
        ys[key] = { o1: y1 ? y1.o : null, c1: y1 ? y1.c : null, o5: y5 ? y5.o : null, c5: y5 ? y5.c : null }; _yoriSave();
      }
      return { st: "ok" };
    });
  })["catch"](function(e) { return { st: "err", msg: String((e && e.message) || e) }; });
}
function _elAllCeRow(s, alpha, cutLine, caRel) {
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var A = Number(alpha); if (isNaN(A)) return null;
  var cut = cutLine != null ? cutLine : 15;
  var already = _epCeOn(s) && s.ceOn === true;
  var base = already ? Object.assign({}, s, { ceOn: undefined }) : s;
  var r0 = _epResolve(base, A);
  if (!r0 || r0.epIdx < 0) return { skip: "noep" };
  if (r0.judge !== "ok") return { skip: "x", k0: r0.epIdx };
  var k0 = r0.epIdx, lg = r0.legs[k0], c = lg.c, src = "rec";
  if (c == null && caRel) { c = caRel(k0); src = "ca"; }
  if (c == null || isNaN(Number(c))) return { skip: "noconf", k0: k0 };
  c = Number(c);
  var cp = _elHoldFinalParts(s, A, cut), cur = cp ? cp.main : null, alt, kind, up = c > A;
  if (already) {
    alt = cur;
    var ra = _epResolve(s, A);
    kind = (ra && ra.ce) ? "up" : (ra && ra.epIdx >= 0 && ra.judge === "ok") ? "later" : "miss";
  } else {
    var v = Object.assign({}, s, { ceOn: true, ceIdx: k0, ceTopPx: null });
    if (src === "ca") _epCeWriteLeg(v, { h: lg.h, c: c, role: lg.role });
    var ap = _elHoldFinalParts(v, A, cut), rr = _epResolve(v, A);
    alt = ap ? ap.main : null;
    kind = (rr && rr.ce) ? "up" : (rr && rr.epIdx >= 0 && rr.judge === "ok") ? "later" : "miss";
  }
  if (cur == null && alt == null) return { skip: "noamt", k0: k0 };
  var diff = (alt || 0) - (cur || 0);
  var gain = (up && !already) ? Math.round((c - A) * 100 * _SN_K) : null;   // 2026-11-20s 1000株換算（cur/alt と同じ単位）
  return { k0: k0, a: A, c: c, src: src, up: up, kind: kind, already: already, five: _epIs5mConf(s.time, k0), cur: cur, alt: alt, diff: diff,
    gain: gain, d2: gain != null ? diff - gain : null };
}
// 集計。rows＝_elAllCeRow の結果（skipでないもの）。
function _elAllCeAgg(rows) {
  var o = { n: 0, up: 0, down: 0, later: 0, miss: 0, already: 0, upAmt: 0, downAmt: 0, cur: 0, alt: 0, diff: 0, gain: 0, d2: 0, d3: 0, ca: 0, curWin: 0, altWin: 0, curLoss: 0, altLoss: 0 };
  (rows || []).forEach(function(x) {
    if (!x || x.skip) return;
    o.n++;
    if (x.up) { o.up++; o.upAmt += x.c - x.a; } else { o.down++; o.downAmt += x.c - x.a; }
    if (x.kind === "later") o.later++; else if (x.kind === "miss") o.miss++;
    if (x.already) o.already++;
    if (x.src === "ca") o.ca++;
    o.cur += x.cur || 0; o.alt += x.alt || 0; o.diff += x.diff;
    if ((x.cur || 0) > 0) o.curWin++; else if ((x.cur || 0) < 0) o.curLoss++;
    if ((x.alt || 0) > 0) o.altWin++; else if ((x.alt || 0) < 0) o.altLoss++;
    if (!x.already) { if (x.gain != null) { o.gain += x.gain; o.d2 += x.d2; } else o.d3 += x.diff; }
  });
  o.upRate = o.n ? o.up / o.n : null;
  o.upAvg = o.up ? o.upAmt / o.up : null;
  o.downAvg = o.down ? o.downAmt / o.down : null;
  return o;
}
// ===== エントリー確度（A/B/C）2026-11-20（ユーザー要望・記録フォームの「確定待ちor直上VAP」欄と統合＝案1・EPナビにも表示）=====
//   A＝このラインこそが最終天井→全株ここ（確定待ちオフ）／B＝基準ライン＋さらにOSも否定できない→①基準ライン（α値）＋②確定待ちor直上VAP に分割／C＝自信なし→確定待ちor直上VAPのみ（確定待ちオン）。
//   保存: signal.kakudo（"A"/"B"/"C"・既存記録は未設定のまま＝読み替えない）・signal.bRatio（Bのときだけ＝①の割合%・10%刻み）。ceOn は A→false・B/C→true。
//   Bの想定損益＝①の割合×（確定待ちを外した損益）＋②の割合×（確定待ちの損益・入らなければ0円）＝ _elHoldFinalParts の入口で混ぜる（⚖ Bの割合 と同じ計算）。
//   割合の初期値＝設定 custom.bRatioDef（既定50・⚖ Bの割合 タブで変更）。株数は扱わない（ユーザー決定）。
//   EPナビ（app-04 _EpnCalcForm / 早見カード）も同じ部品で選ぶ：保存EP item.kakudo / item.bRatio / item.ceTopPx（直上VAP＝株価）。記録とはつながない（ユーザー決定）。
// 2026-11-20z D（ユーザー要望）＝Aに近いが自信がない→株数を抑えて全株ここでエントリー（確定待ちしない＝計算はA）。株数＝signal.dShares（記録ごと・100株刻み・初期値＝設定 custom.dSharesDef・既定200株）。
//   Dの損益は株数の分だけ縮める（ユーザー決定）＝1000株換算（×_SN_K）の代わりに ×株数/100（_elKWrap の _snKFac）。合計・分析・グレードもその額。記録の保存値は100株のまま（_snK100）。
// 2026-11-22 D＝Cの分割（①確定待ちor直上VAP＋②さらに上の直上VAP＝指値・signal.ce2TopPx）・これまでのD（株数）はEへ（app-01 一回性 _migKakudoDE1122）。ボタンは文字だけ（ユーザー指示）。
var _KAKUDO = [["A", "A", "A 最終天井：このラインこそが最終天井＝全株ここでエントリー（確定待ちしない）"], ["B", "B", "B 分割：このラインが基準・さらにOSする可能性も否定できない＝①基準ライン＋②確定待ちor直上VAP に分割"], ["C", "C", "C 自信なし：確定待ちor直上VAPのみ"], ["D", "D", "D 自信なし分割：①確定待ちor直上VAP＋②直上VAP②（指値）に分割"], ["E", "E", "E：Aに近いが自信がない＝株数を抑えて全株ここでエントリー（確定待ちしない）"], ["F", "F", "F：①基準ライン＋②確定待ちor直上VAP に分割・合計はAと同じ1000株（①の株数を指定＝200株なら ①200株＋②800株）"]];   // F 2026-11-25
var _KAKUDO_COL = { A: { fg: "#15803D", bg: "#DCFCE7", bd: "#86EFAC" }, B: { fg: "#C2410C", bg: "#FFEDD5", bd: "#FDBA74" }, C: { fg: "#57534E", bg: "#E7E5E4", bd: "#A8A29E" }, D: { fg: "#7E22CE", bg: "#F3E8FF", bd: "#D8B4FE" }, E: { fg: "#1D4ED8", bg: "#DBEAFE", bd: "#93C5FD" }, F: { fg: "#BE185D", bg: "#FCE7F3", bd: "#F9A8D4" } };
function _kdSplit(k) { return k === "B" || k === "D" || k === "F"; }
function _kdBLike(k) { return k === "B" || k === "F"; }   // F＝Bの株数版（入り方はBと同じ）2026-11-25
function _kdShares(k) { return k === "E" || k === "F"; }   // 株数で損益を出す確度   // 割合で分ける確度
// 2026-11-25 「確定浮き足残り」＝OS1（5分足の確定足の最後の1分足・例 9:49）の確定を待ち、必ずその終値で入るシグナル（ユーザー指示）。
//   基準ライン＝OS1の終値（新規はCAから自動・既存は「OS1の終値に合わせる」ボタン）・VAP値0・VAP補正/RN補正なし・直上VAP①は使わない・確度はC・Dだけ（Dの②＝①の約定値＋〇円）。
//   計算：_epResolve が OS1 の終値で約定（終値がα以下でも入る）。シグナルに含まれていれば対象（他のシグナルと一緒でも）。
var _SN_CLOSE_SIG = "確定浮き足残り";
function _snCloseSigTags(tags) { return Array.isArray(tags) && tags.indexOf(_SN_CLOSE_SIG) >= 0; }
function _snCloseSig(s) { return !!s && (_snCloseSigTags(s.tags) || s.tag === _SN_CLOSE_SIG); }
var _SN_CLOSE_KD = ["C", "D"];
// 計算に効かせるのは signal.closeEp===true の記録だけ（新規は保存時に付く・既存はフォームの「OS1の終値に合わせる」で付く＝開いただけでは変わらない）
function _snCloseEp(s) { return !!s && s.closeEp === true && _snCloseSig(s); }
function _kakudoOf(s) { var k = s && s.kakudo; return (k === "A" || k === "B" || k === "C" || k === "D" || k === "E" || k === "F") ? k : null; }
function _dSharesClamp(v) { v = Number(v); if (isNaN(v) || v <= 0) return 200; return Math.max(100, Math.round(v / 100) * 100); }
function _dSharesDef(data) { var v = data && data.custom ? data.custom.dSharesDef : null; return (v == null || v === "") ? 200 : _dSharesClamp(v); }
function _dSharesOf(s) { return (s && s.dShares != null && s.dShares !== "") ? _dSharesClamp(s.dShares) : 200; }
// Dの株数（100株ずつ）。props: value, onChange(v), def(設定の初期値), onSetDef(v)（この株数を初期値にする）, small
function _DSharesCtl(p) {
  var v = _dSharesClamp(p.value), sm = !!p.small, c = _KAKUDO_COL.E;
  var btn = function(lbl, d, k) { return React.createElement("button", { key: k, type: "button", disabled: (d < 0 && v <= 100) || (d > 0 && p.max != null && v >= p.max), onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); var nv = _dSharesClamp(v + d); if (p.max != null) nv = Math.min(p.max, nv); p.onChange(nv); },
    style: { padding: "0 6px", fontSize: sm ? 10 : 11, fontWeight: 800, lineHeight: 1.5, border: "1px solid " + c.bd, background: "#fff", color: c.fg, borderRadius: 4, cursor: "pointer" } }, lbl); };
  var sub = { padding: "0 6px", fontSize: 9.5, fontWeight: 700, lineHeight: 1.5, border: "1px solid #D6D3D1", background: "#fff", color: "#78716C", borderRadius: 4, cursor: "pointer", whiteSpace: "nowrap" };
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4, flexWrap: "wrap" } },
    React.createElement("span", { style: { fontSize: sm ? 10 : 11, fontWeight: 800, color: "#78716C" } }, p.lbl || "株数"),
    React.createElement("span", { style: { fontSize: sm ? 11 : 13, fontWeight: 800, color: c.fg, fontVariantNumeric: "tabular-nums" } }, v.toLocaleString() + "株"),
    btn("−", -100, "m"), btn("＋", 100, "p"),
    (p.def != null && v !== p.def) ? React.createElement("button", { key: "d", type: "button", title: "設定の初期値に戻す", onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); p.onChange(p.def); }, style: sub }, "↺ " + p.def + "株") : null,
    (p.onSetDef && p.def != null && v !== p.def) ? React.createElement("button", { key: "sd", type: "button", title: "これからの" + (p.kd === "F" ? "F" : "E") + "の初期値をこの株数にする（設定に保存）", onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); p.onSetDef(v); }, style: sub }, "この株数を初期値に") : null);
}
function _fShSetDefFn(save) { return save ? function(v) { var r = _fRatioOfSh(Math.min(1000, _dSharesClamp(v))); save(function(prev) { return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { fRatioDef: r }) }); }); } : null; }   // F の①の株数の初期値＝Fの割合の初期値（custom.fRatioDef）に保存 2026-12-07
function _dSharesSetDefFn(save) { return save ? function(v) { v = _dSharesClamp(v); save(function(prev) { return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { dSharesDef: v }) }); }); } : null; }
function _bRatioClamp(v) { v = Number(v); if (isNaN(v)) return 50; return Math.max(0, Math.min(100, Math.round(v / 10) * 10)); }
function _bRatioDef(data, kd) { var v = data && data.custom ? data.custom[kd === "D" ? "dRatioDef" : kd === "F" ? "fRatioDef" : "bRatioDef"] : null; return (v == null || v === "") ? 50 : _bRatioClamp(v); }   // kd＝"D" なら Dの割合の初期値（custom.dRatioDef）2026-11-22
function _bRatioOf(s) { if (s && s.kakudo === "F") return _fRatioOfSh(_dSharesOf(s)); return (s && s.bRatio != null && s.bRatio !== "") ? _bRatioClamp(s.bRatio) : 50; }   // 2026-12-07 F＝株数欄がEP①の株数・合計はAと同じ1000株（①の割合＝株数÷1000）
function _fRatioOfSh(sh) { sh = Number(sh); if (isNaN(sh)) return 20; return Math.max(0, Math.min(100, Math.round(sh / 10))); }
function _fShDef(data) { return Math.max(100, Math.min(1000, _bRatioDef(data, "F") * 10)); }   // Fの①の株数の初期値＝Fの割合の初期値（custom.fRatioDef）×10
function _bRatioLbl(w) { return (w / 10) + ":" + ((100 - w) / 10); }   // 表示は10を基準に「3:7」（保存は①の%のまま）2026-11-20g
// A/B/C の3択ボタン。props: value, onChange(k), small, title
function _KakudoSeg(p) {
  var sm = !!p.small;
  return React.createElement("span", { style: { display: "inline-flex", border: "1px solid #D6D3D1", borderRadius: 7, overflow: "hidden", verticalAlign: "middle", flexShrink: 0 } },
    _KAKUDO.filter(function(o) { return !p.only || p.only.indexOf(o[0]) >= 0; }).map(function(o, i) {   // p.only＝選べる確度だけ（確定浮き足残り＝C・D）2026-11-25
      var on = p.value === o[0], c = _KAKUDO_COL[o[0]];
      return React.createElement("button", { key: o[0], type: "button", title: o[2], onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (p.onChange) p.onChange(o[0]); },
        style: { padding: sm ? "1px 6px" : "2px 9px", fontSize: sm ? 10 : 11, fontWeight: 800, whiteSpace: "nowrap", border: "none", borderLeft: i ? "1px solid #D6D3D1" : "none", cursor: "pointer",
          background: on ? c.bg : "#fff", color: on ? c.fg : "#78716C", minHeight: (typeof IS_TOUCH !== "undefined" && IS_TOUCH) ? (sm ? 24 : 30) : null } }, (sm || p.letters) ? o[0] : o[1]);
    }));
}
// Bの割合（①:②）を10%ずつ動かす部品。props: value(①%), onChange(v), def(設定の初期値), small
function _BRatioCtl(p) {
  var w = _bRatioClamp(p.value), sm = !!p.small, c = _KAKUDO_COL[p.kd === "D" ? "D" : p.kd === "F" ? "F" : "B"];
  var btn = function(lbl, d, k) {
    return React.createElement("button", { key: k, type: "button", onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); p.onChange(_bRatioClamp(w + d)); }, disabled: (d < 0 ? w <= 0 : w >= 100),
      style: { padding: "0 6px", fontSize: sm ? 10 : 11, fontWeight: 800, lineHeight: 1.5, border: "1px solid " + c.bd, background: "#fff", color: c.fg, borderRadius: 4, cursor: "pointer" } }, lbl);
  };
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4, flexWrap: "wrap" } },
    React.createElement("span", { style: { fontSize: sm ? 10 : 11, fontWeight: 800, color: c.fg, fontVariantNumeric: "tabular-nums" } }, (w / 10) + "：" + ((100 - w) / 10)),
    React.createElement("span", { style: { display: "inline-flex", width: sm ? 50 : 70, height: 6, borderRadius: 3, overflow: "hidden", background: "#E7E5E4" } },
      React.createElement("span", { style: { width: w + "%", background: c.bd } }), React.createElement("span", { style: { width: (100 - w) + "%", background: c.fg } })),
    btn("−", -10, "m"), btn("＋", 10, "p"),
    (p.def != null && w !== p.def) ? React.createElement("button", { key: "d", type: "button", onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); p.onChange(p.def); }, title: "設定の初期値に戻す（⚖ 分割の割合 タブで変更）",
      style: { padding: "0 6px", fontSize: 9.5, fontWeight: 700, lineHeight: 1.5, border: "1px solid #D6D3D1", background: "#fff", color: "#78716C", borderRadius: 4, cursor: "pointer" } }, "↺ " + _bRatioLbl(p.def)) : null);
}
// ⚖ Bの割合 タブへ移る（記録フォーム・EPナビのBの欄のボタン）2026-11-20c。_snBSplitReq を立てて "sn-open-bsplit" を投げる＝
//   App（app-08）が記録帳を開き、EntryLogViewBody が 全体・⏳(view "ce") に、_ElCeTabs が「⚖ Bの割合」サブタブにする（初回描画は _snBSplitReq を見る・開いている最中はイベントで切替）。
var _snBSplitReq = false;
function _snOpenBSplit() { _snBSplitReq = true; try { window.dispatchEvent(new Event("sn-open-bsplit")); } catch (e) {} }
function _BSplitLinkBtn(p) {
  // 2026-11-20u 画面を移らず上に重ねて開く（ユーザー指示「入力中の記録画面から別画面に移らない」）。中身は記録帳の ⚖ Bの割合（app-06 _ElBSplitSection）と同じ。
  //   母数＝記録帳の「全体・全期間」と同じ（v2・合計算入・VAP値あり・データのみ/仮/算入外銘柄/時間かぶり除外を除く）。data が無いときは従来どおり記録帳へ移る。
  var _uo = useState(false), open = _uo[0], setOpen = _uo[1];
  var data = p.data;
  var btn = React.createElement("button", { type: "button", title: p.title || "過去の全記録で ①:② の割合ごとの合計・勝率・最大負けなどを見ます（この画面の上に開きます）",
    onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (!data) { if (p.onBefore) p.onBefore(); _snOpenBSplit(); return; } setOpen(true); },
    style: { padding: "1px 8px", fontSize: p.small ? 9.5 : 10.5, fontWeight: 800, lineHeight: 1.6, border: "1px solid #FDBA74", background: "#fff", color: "#C2410C", borderRadius: 5, cursor: "pointer", whiteSpace: "nowrap" } }, "⚖ 割合のデータを見る");
  if (!open || !data) return btn;
  var recs = _snAllAmtRecs(data);
  var close = function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); setOpen(false); };
  return React.createElement(React.Fragment, null, btn,
    ReactDOM.createPortal(React.createElement("div", { onClick: close, style: { position: "fixed", inset: 0, zIndex: 120000, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "24px 12px", overflowY: "auto", boxSizing: "border-box" } },
      React.createElement("div", { onClick: function(ev) { ev.stopPropagation(); }, style: { background: "#fff", borderRadius: 12, padding: "14px 16px", width: "100%", maxWidth: 980, boxShadow: "0 10px 30px rgba(0,0,0,0.3)", boxSizing: "border-box", position: "relative" } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 } },
          React.createElement("div", { style: { fontSize: 15, fontWeight: 800, color: "#C2410C" } }, "⚖ 分割の割合（全記録・" + recs.length + "件）"),
          React.createElement("button", { type: "button", onClick: close, title: "閉じる", style: { fontSize: 18, lineHeight: 1, padding: "4px 10px", border: "1px solid #ddd", background: "#fff", borderRadius: 8, cursor: "pointer", color: "#555" } }, "×")),
        (typeof _ElBSplitSection === "function") ? React.createElement(_ElBSplitSection, { recs: recs, aiOf: function(r) { return _elAlphaInfo(r, data); }, data: data, save: p.save || null, kd: p.kd }) : null)),
      document.body));
}
// 一覧・カード用の小さな印（A/B 50:50/C）。s＝記録 or EPナビの保存EP
function _kakudoBadge(s, key) {
  var k = _kakudoOf(s); if (!k) return null;
  var c = _KAKUDO_COL[k];
  return React.createElement("span", { key: key, title: (_KAKUDO.filter(function(o) { return o[0] === k; })[0] || [0, 0, ""])[2], style: { fontSize: 9.5, fontWeight: 800, color: c.fg, background: c.bg, border: "1px solid " + c.bd, borderRadius: 4, padding: "0 5px", whiteSpace: "nowrap", lineHeight: 1.5 } },
    "確度" + k + (_kdSplit(k) ? " " + _bRatioLbl(_bRatioOf(s)) : "") + (_kdShares(k) ? " " + (k === "F" ? "①" : "") + _dSharesOf(s) + "株" : ""));
}
// ===== 🎯 確定待ち vs 直上VAP 2026-11-20（ユーザー要望「確度BのEP②と確度Cで、確定待ちで入るべきか直上VAPで待つべきか」）=====
// 対象＝記録に直上VAP（signal.ceTopPx）が入っていて、最終EP（α）より上の記録。各記録の「EP②（確定待ちor直上VAP）の分だけ」の想定損益（1000株換算・Bの割合は混ぜない）を3通りで出す:
//   併用＝今の規約（エントリー足で直上VAPに届けば直上VAPで約定／届かなければ終値＞EPで終値約定／終値≦EPなら次の足でα値）。
//   確定待ちだけ＝直上VAPを使わない（終値＞EPで終値約定／終値≦EPなら次の足でα値／OS3まで無ければ入らず0円）。
//   直上VAPだけ＝直上VAPに指値を置いたまま（OS1〜OS3でその値段を上抜けた最初の足で直上VAPで約定・届かなければ入らず0円）。
// 終値が未入力ならCAの1分足の終値で補う（_allCeCaRel・記録には書かない）。
// 返り値: {skip:"noep"|"x"|"low"|"noconf"} か {k0, tp(直上VAP・基準ライン比), c, src, both, ce, top, bothKind("top"/"close"/"later"/"miss"), ceKind, topIn, topIdx, kd}
function _elCeTopRow(s, alpha, cutLine, caRel) {
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var tp = _epCeTopRel(s); if (tp == null) return null;
  var A = Number(alpha); if (isNaN(A)) return null;
  var cut = cutLine != null ? cutLine : 15;
  var base = Object.assign({}, s, { ceOn: undefined });
  var r0 = _epResolve(base, A);
  if (!r0 || r0.epIdx < 0) return { skip: "noep" };
  if (r0.judge !== "ok") return { skip: "x", k0: r0.epIdx };
  if (!(tp > A)) return { skip: "low", k0: r0.epIdx };
  var k0 = r0.epIdx, lg = r0.legs[k0], c = lg.c, src = "rec";
  if (c == null && caRel) { c = caRel(k0); src = "ca"; }
  if (c == null || isNaN(Number(c))) return { skip: "noconf", k0: k0 };
  var v = Object.assign({}, s, { ceOn: true, ceIdx: k0 });
  if (src === "ca") _epCeWriteLeg(v, { h: lg.h, c: Number(c), role: lg.role });
  var vc = Object.assign({}, v, { ceTopPx: null });
  var amt = function(x, a) {
    var r = _epResolve(x, a);
    if (!r || r.epIdx < 0 || r.judge !== "ok") return { amt: 0, inn: false, r: r };
    var p = _elHoldFinalParts0(x, a, cut);
    return { amt: (p && p.main != null) ? p.main : 0, inn: true, r: r };
  };
  var kindOf = function(o) { return !o.inn ? "miss" : (o.r.ce ? (o.r.top ? "top" : "close") : "later"); };
  var both = amt(v, A), ce = amt(vc, A), top = amt(base, tp);
  return { k0: k0, a: A, tp: tp, c: Number(c), src: src, both: both.amt, ce: ce.amt, top: top.amt,
    bothKind: kindOf(both), ceKind: kindOf(ce), topIn: top.inn, topIdx: top.inn ? top.r.epIdx : -1, kd: _kakudoOf(s) };
}
// ===== ⏭ 次の足：基準ライン vs 直上VAP 2026-11-20（ユーザー要望「最初のエントリー足でEP②が入らなかったとき、次の足は基準ラインで入るか直上VAPまで待つか」）=====
// 対象＝記録に直上VAPがあり（最終EPより上）、最初の足（α値に最初に届いた足＝①のEP足）で ②が入らなかった記録＝高値が直上VAPに届かず・終値がEP以下。
// EP②の分だけの想定損益（1000株換算・Bの割合は混ぜない）を2通りで出す：
//   基準ライン（今の規約）＝次の足からα値で約定（_epResolve の確定待ちの規約どおり・OS3まで届かなければ入らず0円）。
//   直上VAPまで待つ＝次の足1本だけ直上VAPに指値。その足の高値が直上VAPに届けば直上VAPで約定・届かなければ②は入らず0円（①だけ）。
// 最初の足の終値が未入力ならCAの1分足の終値で補う（_allCeCaRel・記録には書かない）。
// 返り値: {skip:"noep"|"x"|"low"|"noconf"|"topk0"|"closeup"|"nonext"} か {k0, a, tp, c, src, line, lineIn, lineIdx, top, topIn, kd}
function _elNextTopRow(s, alpha, cutLine, caRel) {
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var tp = _epCeTopRel(s); if (tp == null) return null;
  var A = Number(alpha); if (isNaN(A)) return null;
  var cut = cutLine != null ? cutLine : 15;
  var base = Object.assign({}, s, { ceOn: undefined });
  var r0 = _epResolve(base, A);
  if (!r0 || r0.epIdx < 0) return { skip: "noep" };
  if (r0.judge !== "ok") return { skip: "x", k0: r0.epIdx };
  if (!(tp > A)) return { skip: "low", k0: r0.epIdx };
  var k0 = r0.epIdx, lg = r0.legs[k0], c = lg.c, src = "rec";
  if (_epTopHit(s, lg.h, tp, A)) return { skip: "topk0", k0: k0 };
  if (c == null && caRel) { c = caRel(k0); src = "ca"; }
  if (c == null || isNaN(Number(c))) return { skip: "noconf", k0: k0 };
  if (Number(c) > A) return { skip: "closeup", k0: k0 };
  var lg1 = r0.legs[k0 + 1];
  if (!lg1 || lg1.h == null) return { skip: "nonext", k0: k0 };
  var v = Object.assign({}, s, { ceOn: true, ceIdx: k0 });
  if (src === "ca") _epCeWriteLeg(v, { h: lg.h, c: Number(c), role: lg.role });
  var amt = function(x, a) {
    var r = _epResolve(x, a);
    if (!r || r.epIdx < 0 || r.judge !== "ok") return { amt: 0, inn: false, r: r };
    var p = _elHoldFinalParts0(x, a, cut);
    return { amt: (p && p.main != null) ? p.main : 0, inn: true, r: r };
  };
  var line = amt(v, A);
  var top = { amt: 0, inn: false };
  if (Number(lg1.h) >= tp) { var t2 = amt(base, tp); if (t2.inn && t2.r.epIdx === k0 + 1) top = t2; }
  return { k0: k0, a: A, tp: tp, c: Number(c), src: src, line: line.amt, lineIn: line.inn, lineIdx: line.inn ? line.r.epIdx : -1, top: top.amt, topIn: top.inn, kd: _kakudoOf(s) };
}
// ===== ⏸ 終値で入る vs 待つ 2026-11-22（ユーザー要望「直上VAPまで上がらずにEP①より上で確定したとき、その時点で入らず次の足で直上VAPまで待つべきか」）=====
// 対象＝記録に直上VAPがあり（最終EPより上）、最初の足（α値に最初に届いた足）で 高値が直上VAPに届かず・終値がEPより上だった記録（⏭ の反対の場面）。
// EP②（確定待ちor直上VAP）の分だけの想定損益（1000株換算・Bの割合は混ぜない）を2通りで出す：
//   終値で入る（今の決まり）＝その足の終値で約定。
//   待つ＝その足では入らず、次の足1本だけ直上VAPに指値。次の足の高値が直上VAPを上抜ければ直上VAPで約定・届かなければ②は入らず0円。次の足がOS4・OS5でも可（_epFrom）。
// 最初の足の終値が未入力ならCAの1分足の終値で補う（_allCeCaRel・記録には書かない）。返り値の形は _elNextTopRow と同じ（line＝終値で入る・top＝待つ）。
function _elCloseWaitRow(s, alpha, cutLine, caRel) {
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var tp = _epCeTopRel(s); if (tp == null) return null;
  var A = Number(alpha); if (isNaN(A)) return null;
  var cut = cutLine != null ? cutLine : 15;
  var base = Object.assign({}, s, { ceOn: undefined });
  var r0 = _epResolve(base, A);
  if (!r0 || r0.epIdx < 0) return { skip: "noep" };
  if (r0.judge !== "ok") return { skip: "x", k0: r0.epIdx };
  if (!(tp > A)) return { skip: "low", k0: r0.epIdx };
  var k0 = r0.epIdx, lg = r0.legs[k0], c = lg.c, src = "rec";
  if (_epTopHit(s, lg.h, tp, A)) return { skip: "topk0", k0: k0 };
  if (c == null && caRel) { c = caRel(k0); src = "ca"; }
  if (c == null || isNaN(Number(c))) return { skip: "noconf", k0: k0 };
  if (!(Number(c) > A)) return { skip: "closedn", k0: k0 };
  var lg1 = r0.legs[k0 + 1];
  if (!lg1 || lg1.h == null) return { skip: "nonext", k0: k0 };
  var v = Object.assign({}, s, { ceOn: true, ceIdx: k0 });
  if (src === "ca") _epCeWriteLeg(v, { h: lg.h, c: Number(c), role: lg.role });
  var amt = function(x, a) {
    var r = _epResolve(x, a);
    if (!r || r.epIdx < 0 || r.judge !== "ok") return { amt: 0, inn: false, r: r };
    var p = _elHoldFinalParts0(x, a, cut);
    return { amt: (p && p.main != null) ? p.main : 0, inn: true, r: r };
  };
  var line = amt(v, A);
  var top = { amt: 0, inn: false };
  if (Number(lg1.h) >= tp) { var t2 = amt(Object.assign({}, base, { _epFrom: k0 + 1 }), tp); if (t2.inn && t2.r.epIdx === k0 + 1) top = t2; }
  return { k0: k0, a: A, tp: tp, c: Number(c), src: src, line: line.amt, lineIn: line.inn, lineIdx: line.inn ? line.r.epIdx : -1, top: top.amt, topIn: top.inn, kd: _kakudoOf(s) };
}
// 記録フォームの直上VAPトグルの右の一行（結論）＋「詳しく見る」（重ね窓・中身は app-06 _ElCloseWaitSection）2026-11-22。
//   母数＝⚖ の重ね窓と同じ（_snAllAmtRecs）。終値が未入力の記録は、この端末に読み込み済みのCAだけで補う（入力中は通信しない・重ね窓の「CAから終値を補う」で読む）。
function _snAllAmtRecs(data) {
  return _elCollectAllSignals(data).filter(function(r) {
    var d = (r && r.date) || "";
    return r && r.signal && !_elIsEmaRefPeriod(d) && _vapWorld(d) && _epIsV2(r.signal) && _elInclTotal(r.signal) && _vapOf(r.signal) != null
      && !_isDataOnly(data, r) && !_elIsProvisional(r.signal) && _elAmtRecOk(r) && !_elCollExcluded(data, r, null);
  });
}
function _CloseWaitLine(p) {
  var data = p.data;
  var _uo = useState(false), open = _uo[0], setOpen = _uo[1];
  var _ut = useState(0), tick = _ut[0], setTick = _ut[1];
  var res = useMemo(function() {
    if (!data) return null;
    var recs = _snAllAmtRecs(data), n = 0, line = 0, top = 0;
    recs.forEach(function(r) {
      var a = _elAlphaInfo(r, data) || {};
      var x = _elCloseWaitRow(r.signal, a.alpha, a.cutLine, function(k) { return _allCeCaRel(r.signal, r.stock, r.date, k); });
      if (!x || x.skip) return;
      n++; line += x.line; top += x.top;
    });
    return { recs: recs, n: n, line: line, top: top };
  }, [data, tick]);
  if (!res) return null;
  var _f = function(v) { return React.createElement("span", { style: { fontWeight: 800, color: _elPnlColor(v), fontVariantNumeric: "tabular-nums" } }, _elPnlFmt(Math.round(v))); };
  var verdict = !res.n ? "対象の記録なし" : res.top > res.line ? "→ 待つ方が良い" : res.line > res.top ? "→ 終値で入る方が良い" : "→ 同じ";
  var close = function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); setOpen(false); setTick(function(t) { return t + 1; }); };
  var line = React.createElement("span", { title: "過去の全記録のうち、最初の足で直上VAPに届かず終値がEPより上だった記録で、EP②の分だけの想定損益（1000株換算・割合は混ぜない）を比べた合計。待つ＝その足では入らず、次の足1本だけ直上VAPに指値（届かなければ0円）。",
    style: { display: "inline-flex", alignItems: "center", gap: 5, flexWrap: "wrap", fontSize: 10.5, fontWeight: 700, color: "#57534E", padding: "1px 7px", border: "1px solid #E7E5E4", borderRadius: 6, background: "#FAFAF9" } },
    React.createElement("span", { style: { color: "#78716C" } }, "⏸ 届かず終値>EPのとき："),
    res.n ? [React.createElement("span", { key: "a" }, "終値で入る "), _f(res.line), React.createElement("span", { key: "b" }, "／待つ "), _f(res.top), React.createElement("span", { key: "c", style: { color: "#78716C" } }, "（" + res.n + "件）")] : null,
    React.createElement("span", { style: { color: res.n ? (res.top > res.line ? "#7C3AED" : res.line > res.top ? "#C2410C" : "#78716C") : "#A8A29E", fontWeight: 800 } }, verdict),
    React.createElement("button", { type: "button", onClick: function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); setOpen(true); }, title: "記録ごとの表を見る（この画面の上に開きます）",
      style: { padding: "0 7px", fontSize: 10, fontWeight: 800, lineHeight: 1.6, border: "1px solid #C4B5FD", background: "#fff", color: "#7C3AED", borderRadius: 5, cursor: "pointer", whiteSpace: "nowrap" } }, "詳しく見る"));
  if (!open) return line;
  return React.createElement(React.Fragment, null, line,
    ReactDOM.createPortal(React.createElement("div", { onClick: close, style: { position: "fixed", inset: 0, zIndex: 120000, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "24px 12px", overflowY: "auto", boxSizing: "border-box" } },
      React.createElement("div", { onClick: function(ev) { ev.stopPropagation(); }, style: { background: "#fff", borderRadius: 12, padding: "14px 16px", width: "100%", maxWidth: 980, boxShadow: "0 10px 30px rgba(0,0,0,0.3)", boxSizing: "border-box", position: "relative" } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 } },
          React.createElement("div", { style: { fontSize: 15, fontWeight: 800, color: "#7C3AED" } }, "⏸ 終値で入る vs 待つ（全記録）"),
          React.createElement("button", { type: "button", onClick: close, title: "閉じる", style: { fontSize: 18, lineHeight: 1, padding: "4px 10px", border: "1px solid #ddd", background: "#fff", borderRadius: 8, cursor: "pointer", color: "#555" } }, "×")),
        (typeof _ElCloseWaitSection === "function") ? React.createElement(_ElCloseWaitSection, { recs: res.recs, aiOf: function(r) { return _elAlphaInfo(r, data); }, data: data }) : null)),
      document.body));
}
// ===== ⚖ エントリー確度B の割合（反実仮想）2026-11-20（ユーザー要望「Bの分割割合を過去記録から算出してから決める」）=====
// B＝①基準ライン（α値）で先に入る分＋②確定待ちor直上VAPで入る分。割合ごとの比較は app-06 _ElBSplitSection。
//   p1＝①だけで入った想定損益（確定待ちを外した記録＝α値に最初に届いた足でα値約定）。
//   p2＝②だけで入った想定損益（その足に確定待ちを付けた記録。記録に直上VAPがあればそれも使う＝_epResolve の規約どおり：
//       直上VAPに届けば直上VAPで約定／終値＞EPなら終値で約定／終値≦EPならその足では入らず次の足でα値／OS3まで届かなければ入らず＝0円）。
//   確定待ちを付けてある記録は②＝記録のまま。終値が未入力ならCAの1分足の終値で補う（_allCeCaRel・記録には書かない）。
// 返り値: {skip:"noep"|"x"|"noconf"|"noamt"} か {k0, a, src, already, kind("top"/"up"/"later"/"miss"), p1, p2, px2(②の約定値・水準線比), hasTop}
function _elBSplitRow(s, alpha, cutLine, caRel) {
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var A = Number(alpha); if (isNaN(A)) return null;
  var cut = cutLine != null ? cutLine : 15;
  var already = _epCeOn(s) && s.ceOn === true;
  var base = already ? Object.assign({}, s, { ceOn: undefined }) : s;
  var r0 = _epResolve(base, A);
  if (!r0 || r0.epIdx < 0) return { skip: "noep" };
  if (r0.judge !== "ok") return { skip: "x", k0: r0.epIdx };
  var k0 = r0.epIdx, lg = r0.legs[k0], src = "rec", v;
  var p1p = _elHoldFinalParts0(base, A, cut), p1 = p1p ? p1p.main : null;
  if (already && s.ceIdx === k0) v = s;
  else {
    var c = lg.c;
    if (c == null && caRel) { c = caRel(k0); src = "ca"; }
    if (c == null || isNaN(Number(c))) return { skip: "noconf", k0: k0 };
    v = Object.assign({}, s, { ceOn: true, ceIdx: k0 });
    if (src === "ca") _epCeWriteLeg(v, { h: lg.h, c: Number(c), role: lg.role });
  }
  var rr = _epResolve(v, A), p2p = _elHoldFinalParts0(v, A, cut), p2 = p2p ? p2p.main : null;
  var kind = (rr && rr.ce) ? (rr.top ? "top" : "up") : (rr && rr.epIdx >= 0 && rr.judge === "ok") ? "later" : "miss";
  if (kind === "miss") p2 = 0;
  if (p1 == null && p2 == null) return { skip: "noamt", k0: k0 };
  return { k0: k0, a: A, src: src, already: already, kind: kind, p1: p1 || 0, p2: p2 || 0,
    px2: (rr && rr.epIdx >= 0) ? rr.px : null, hasTop: _epCeTopRel(s) != null };
}
// ⚖ 分割の割合の確度D版 2026-11-22：対象＝確度Dで②（さらに上の直上VAP）が入っている記録だけ（過去の記録には②の値が無いため仮の計算はできない）。
//   p1＝①（確定待ちor直上VAP）だけで入った想定損益・p2＝②（指値・①を持っている間だけ）だけで入った想定損益（入らなければ0円）。kind＝"in"（②約定）/"miss"（②届かず）。
function _elDSplitRow(s, alpha, cutLine) {
  var D = _elSplitDef(s, alpha); if (!D || D.kd !== "D") return null;
  var cut = cutLine != null ? cutLine : 15;
  var r1 = _epResolve(D.sA, D.aA);
  if (!r1 || r1.epIdx < 0) return { skip: "noep" };
  if (r1.judge !== "ok") return { skip: "x", k0: r1.epIdx };
  var p1p = _elHoldFinalParts0(D.sA, D.aA, cut), p1 = p1p ? p1p.main : null;
  if (p1 == null) return { skip: "noamt", k0: r1.epIdx };
  var r2 = _epResolve(D.sC, D.aC), in2 = !!(r2 && r2.judge === "ok" && r2.epIdx >= 0), p2 = 0;
  if (in2) { var p2p = _elHoldFinalParts0(D.sC, D.aC, cut); p2 = (p2p && p2p.main != null) ? p2p.main : 0; }
  return { k0: r1.epIdx, a: D.aA, src: "rec", already: true, kind: in2 ? "in" : "miss", p1: p1, p2: p2, px2: in2 ? D.aC : null, hasTop: true };
}
// 「時刻が確定足」の記録か（既存記録を含む・一覧の目印/絞り込み/記録帳の一覧帯用）2026-10-17b。
//   判定足＝このαで最初にα値を上抜けた足（OS1〜3・確定足で入らない規約は無視）。その足の時刻（OS1＋足番号分）が分の1の位4/9、またはチェック欄で付けた足なら対象。
//   checked＝チェック済み（ceOnを持ち、その足が確定足扱い）＝計算も終値約定。未チェックは計算はα値約定のまま。
//   2026-10-19 確定待ち（手動のみ）: チェック欄で付けた記録だけ＝checkedは常にtrue（時刻だけの「未チェック」候補は廃止）。
function _elCeCand(s, alpha) {
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var legs = _epLegs(s), k0 = -1;
  for (var i = 0; i < Math.min(3, legs.length); i++) { if (_epHit(s, legs[i].h, alpha)) { k0 = i; break; } }
  if (k0 < 0) return null;
  if (!(_epCeOn(s) && _epCeBar(s, k0))) return null;
  return { k0: k0, checked: true, time: _epCeTimeAt(s.time, k0) };
}
// 記録一覧の目印「確定待ち」＋α約定比の差額 2026-10-19（旧「5分確定」）。
// 2026-11-04 ユーザー要望「一覧で確定待ちがわかるように（Eの欄・直上VAPと同じ所・『確定待ち』だけ）」:
//   確定待ちを付けた記録（ceOn===true）は、直上VAPで約定したときも・この足でα値に届かず計算に効かないときも、必ず「確定待ち」の印を出す。
// 2026-11-20 エントリー確度の印（確度A/B 50:50/C）を確定待ちの印の上に出す。
function _elCeBadge(s, alpha, cutLine) {
  var _x = _elCeBadge0(s, alpha, cutLine), _k = _EL_NO_KD ? null : _kakudoBadge(s, "kd");   // 表のエントリー欄では確度はE確度欄へ（2026-11-20）
  if (!_k) return _x;
  if (!_x) return _k;
  return React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 2 } }, _k, _x);
}
function _elCeBadge0(s, alpha, cutLine) {
  var ci = _elCeInfo(s, alpha, cutLine != null ? cutLine : 15);
  var _ceMark = (_epCeOn(s) && s.ceOn === true) ? React.createElement("span", { title: "確定待ちを付けた記録", style: { fontSize: 9, fontWeight: 800, color: "#0E7490", background: "#ECFEFF", border: "1px solid #67E8F9", borderRadius: 4, padding: "0 4px", whiteSpace: "nowrap", lineHeight: 1.5 } }, "確定待ち") : null;
  if (!ci) return _ceMark;
  if (ci.top && _ceMark) { var _ci2 = _elCeBadgeCore(s, alpha, cutLine, ci); return React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 2 } }, _ceMark, _ci2); }
  return _elCeBadgeCore(s, alpha, cutLine, ci);
}
function _elCeBadgeCore(s, alpha, cutLine, ci) {
  var d = ci.diff;
  if (cutLine == null) return React.createElement("span", { title: ci.top ? "直上VAP：確定を待つ間に直上VAPへ届いたので、その値で約定" : ci.ce ? (ci.nx ? "確定待ち：OS" + (ci.ceBar + 1) + "の確定を待ち、次の足（OS" + (ci.epIdx + 1) + "）の始値で約定" : "確定待ち：EP足の終値で約定") : "確定待ち：終値がα以下のためその足では入らず", style: { fontSize: 9, fontWeight: 800, color: "#0E7490", background: "#ECFEFF", border: "1px solid #67E8F9", borderRadius: 4, padding: "0 4px", whiteSpace: "nowrap", lineHeight: 1.5 } }, ci.top ? "直上VAP" : ci.ce ? "確定待ち" : "確定待ち・入らず");   // 損切り値が分からない表では差額を出さない
  return React.createElement("span", {
    title: ci.top ? ("直上VAP：EP足（OS" + (ci.epIdx + 1) + "）で直上VAPに届いたので、その値で約定。α値約定と比べた想定損益の差 " + (d > 0 ? "+" : "") + d.toLocaleString() + "円")
      : ci.ce ? ((ci.nx ? "確定待ち：OS" + (ci.ceBar + 1) + "の確定を待ち、次の足（OS" + (ci.epIdx + 1) + "）の始値で約定。" : "確定待ち：EP足（OS" + (ci.epIdx + 1) + "）の終値で約定。") + "α値約定と比べた想定損益の差 " + (d > 0 ? "+" : "") + d.toLocaleString() + "円")
      : ("確定待ち：OS" + (ci.skipIdx + 1) + "の終値がα以下のためその足では入らず。α値約定と比べた想定損益の差 " + (d > 0 ? "+" : "") + d.toLocaleString() + "円"),
    style: { display: "inline-flex", alignItems: "center", gap: 2, fontSize: 9, fontWeight: 800, color: "#0E7490", background: "#ECFEFF", border: "1px solid #67E8F9", borderRadius: 4, padding: "0 4px", whiteSpace: "nowrap", lineHeight: 1.5 }
  }, ci.top ? "直上VAP" : ci.ce ? "確定待ち" : "確定待ち・入らず",
    React.createElement("span", { style: { fontWeight: 700, color: d > 0 ? "#C0392B" : d < 0 ? "#1E8449" : "#888" } }, (d > 0 ? "+" : d < 0 ? "−" : "±") + Math.abs(d).toLocaleString()));
}
// （旧 _epExpAt＝役割固定の期待度取得は2026-07-06fに削除＝最後の利用者だったOS連鎖セルも_epNextExpAtへ統一・全消費者が次足期待度に移行完了）
// 次足期待度（2026-07-06 統一・正本）: 足x(0=OS1〜3=OS4)の「引け」で下した“次の足へ継続するか”の判断（○=継続/△=中間/×=この足で降りる=見送り・手仕舞い/損切り済=旧データ値）。
// 旧・α値到達期待度(os1/2/3Exp)とH1/H2期待度(holdExp/hold2Exp)を1概念に統一＝足iを保有/継続するかのガバナンスは常に _epNextExpAt(s, i-1)。
// 読み順: ①新フィールド s.nextExp(x+1)（新フォーム保存の正本） ②レガシー導出＝記録時EP位置(採用α)で x<recEp→os(x+1)Exp（待ち足の判断）/ x===recEp→holdExp（EP引けのH1保有判断）/ x===recEp+1→hold2Exp / x>recEp+1→null（既存記録の保有域外＝未記録・×扱い）。
// OS5(x=4)に次足は無い＝xは0〜3のみ。非v2はnull（呼び出し側が生holdExp等へフォールバック）。
function _epNextExpAt(s, x) {
  if (!s || !_epIsV2(s) || x == null || x < 0 || x > 3) return null;
  var nv = s["nextExp" + (x + 1)];
  if (nv != null && nv !== "") return nv;
  var legs = _epLegs(s), a0 = _epOwnAlpha(s), recEp = -1;
  if (a0 != null) { for (var k = 0; k < Math.min(3, legs.length); k++) { if (_epHit(s, legs[k].h, a0)) { recEp = k; break; } } }
  if (recEp >= 0) {
    if (x === recEp) return s.holdExp || null;
    if (x === recEp + 1) return s.hold2Exp || null;
    if (x > recEp + 1) return null;
  }
  return (legs[x] && legs[x].exp) || null;
}
// H1/H2保有ガバナンス期待度の共有ヘルパー（次足期待度・TotPartsと同一規約）2026-07-06e: H1保有=EP足引けの判断/H2保有=H1足引けの判断。v2以外/α無し/E不成立は生の記録値へフォールバック＝採用αでは従来のs.holdExp/s.hold2Expと同値。
function _elH1ExpAt(s, alpha) { var _r = (s && _epIsV2(s) && alpha != null) ? _epResolve(s, alpha) : null; return (_r && _r.epIdx >= 0) ? _epNextExpAt(s, _r.epIdx) : (s ? s.holdExp : null); }
function _elH2ExpAt(s, alpha) { var _r = (s && _epIsV2(s) && alpha != null) ? _epResolve(s, alpha) : null; return (_r && _r.epIdx >= 0) ? _epNextExpAt(s, _r.epIdx + 1) : (s ? s.hold2Exp : null); }
// ×宣言後の到達（judge="x"＝見送り・参考扱い）か。EP足はα到達済みだが手前のOSで×宣言したため集計上ノートレード。
function _epIsXSkip(s, alpha) {
  if (!_epIsV2(s) || alpha == null) return false;
  var r = _epResolve(s, alpha);
  return !!(r && r.judge === "x");
}
// △確信度エントリーか（=EP損益を（）内（参考）のみに算入し本合計（）外＝0にする）。【2026-06-20訂正】
// 判定は「EP足より“前”の足に△の到達期待があるか」。例: OS1△→OS2/OS3がEP、OS2△→OS3がEP。
// OS1がEP（epIdx=0・前足なし）は無条件○。EP足自身の期待度は見ない（OS3足はexp無し）。
// 旧記録(非v2)・α未設定・×見送り(judge≠ok)・前足が全て○/未設定はfalse＝○扱い。
function _epIsTriEntry(s, alpha) {
  if (!_epIsV2(s) || alpha == null) return false;
  var r = _epResolve(s, alpha);
  if (!r || r.judge !== "ok" || r.epIdx < 0) return false;
  for (var i = 0; i < r.epIdx; i++) {
    if (_epNextExpAt(s, i) === "△") return true;   // 次足期待度で判定（採用αでは=legs[i].exp・シミュでEPが後退した時も元EP足のholdExp△を拾える）2026-07-06
  }
  return false;
}
// ×宣言を無視した「見送らず取引していたら」の仮想signal（OS到達期待×を除去→judge=ok化。EP/H1/H2足は高値≥αで不変）。
// EP損益/H損益ヘルパーを当てると、見送り記録の参考損益（取引していた場合の値）が得られる。表示・×見送り分析専用＝合計には一切算入しない（2026-06-16: ×は（）参考からも除外）。
function _epAsTraded(s, alpha) {
  if (!_epIsV2(s)) return s;
  var v = Object.assign({}, s, { os1Exp: null, os2Exp: null });
  // 次足期待度(正本)も待ち足分を除去 2026-07-06e: ×宣言は記録時EPより前の足にあるので、そのnextExpNだけnull化（EP足以降=保有判断は温存）。EP不明(未到達等)はos1/os2に合わせ先頭2足。
  var legs = _epLegs(s), a0 = _epOwnAlpha(s), recEp = -1;
  if (a0 != null) { for (var k = 0; k < Math.min(3, legs.length); k++) { if (_epHit(s, legs[k].h, a0)) { recEp = k; break; } } }
  var upto = recEp >= 0 ? recEp : 2;
  // 2026-12-02 この判定に使うα（試算・分割の②など記録のαと違うことがある）でのEP位置（次の足の始値で入ったときは確定を待った足）まで消す＝×が残って無限に呼び直すのを防ぐ（ユーザー報告）
  if (alpha != null) { var _rT = _epResolve(s, alpha); if (_rT && _rT.epIdx >= 0) upto = Math.max(upto, _rT.nx ? _rT.ceBar : _rT.epIdx); }
  for (var x = 0; x < upto; x++) v["nextExp" + (x + 1)] = null;
  if (alpha != null) { var _rV = _epResolve(v, alpha); if (_rV && _rV.judge === "x") { for (var x2 = 0; x2 < Math.min(4, upto); x2++) { if (_epNextExpAt(v, x2) === "×") v["nextExp" + (x2 + 1)] = "○"; } } }   // 旧フィールドからの読み替えで×が残るときだけ、待ち足の×を○扱いに
  return v;
}
// 損益サマリー表の「OS値列」用の各記録のOS値（2026-06-23）: OS1→OS3を左から見て「算入足の最高値」を返す。
//   EP足（α到達してエントリーした足）は常に算入。それ以外の足は期待度が×/損切り済ならその足以降を打ち切り（除外）、
//   ○/△/未設定は算入。期待度＝EP前の待ち足はα到達期待(os1Exp/os2Exp)・EP後の保有足はH期待(holdExp/hold2Exp)・
//   OS3で待ち足扱い(未達等)は欄なし＝未設定→算入。算入足が無ければnull。旧記録(非v2)はOS1(osVal)をそのまま。
//   alpha未指定時は記録固有の採用α(_epOwnAlpha)でEP位置を決める。OS値の中央/平均はこの値を記録ぶん集めて算出。
// 2026-07-25f 実現OSもOS1〜5へ拡張（想定損益・実現最高・保有時間と同じ手じまい足まで見る）: EPがOS2/OS3にずれた記録やH3/H4まで保有した記録で、
//   実際に到達した足の高値がOS1〜3の外にあると母数から抜けていた。打ち切り規則（保有しない足は算入しない）は不変＝**手じまい足までの最高値**。
//   ※アウトカム盲目の_elOsMaxAll（α到達確率・α目安・指値同値の母数）はEPがOS1〜3でしか成立しない性質上OS1〜3のままで正しい（変更しない）。
function _elOsMaxFiltered(s, alpha) {
  if (!s) return null;
  if (!_epIsV2(s)) return (s.osVal != null && s.osVal !== "") ? Number(s.osVal) : null;
  var a = (alpha != null) ? alpha : _epOwnAlpha(s);
  var legs = _epLegs(s);
  if (!legs.length) return null;
  var epIdx = -1;
  if (a != null) { var r = _epResolve(s, a); if (r) epIdx = r.epIdx; }
  var _cut = function(e) { return e === "×" || e === "損切り済"; };            // 待ち足(EP前)用＝明示×のみ（_epResolve.xBefore と同基準。未記録から見送りは推定できない）
  var _cutHold = function(e) { return e === "×" || e === "損切り済" || !e; };   // 保有足(EP以降)用＝未設定も降りる（_cutExp/_elHoldFinalParts:4890 と同規約）2026-07-29
  var max = null;
  for (var i = 0; i < legs.length; i++) {
    var o = legs[i];
    if (i === epIdx) { if (o.h != null && (max == null || o.h > max)) max = o.h; continue; }
    var _isHold = (epIdx >= 0 && i > epIdx);   // EP以降の保有足か＝未設定も降りる側で判定する 2026-07-29
    var exp = (epIdx >= 0) ? (_isHold ? _epNextExpAt(s, i - 1) : _epNextExpAt(s, i)) : o.exp;   // 保有側=足i-1の引け/待ち側=足iの引けの次足期待度（採用αでは従来と同値・新記録のnextExpN対応）2026-07-06e
    if (_isHold ? _cutHold(exp) : _cut(exp)) break;  // ×/損切り済（保有足は未設定も）→ この足以降を除外（打ち切り）
    if (o.h != null && (max == null || o.h > max)) max = o.h;
  }
  return max;
}
// 分析用の各記録のOS値（2026-06-23）: OS1〜3の最高値を結果に依らず素直に取る（×/損切り足も含む＝アウトカム盲目）。
//   _elOsMaxFiltered（損益サマリーの「OS値列」＝×/損切りで打ち切り＝実現分のOS）と対の版。○△に絞らず全足を母数に入れることで、
//   α目安（到達確率）や帯別の選択バイアス／アウトカム漏れを避ける＝OS値の分布・中央値分析はこちらを使う。旧記録(非v2)はOS1(osVal)。
function _elOsMaxAll(s) {
  if (!s) return null;
  if (!_epIsV2(s)) return (s.osVal != null && s.osVal !== "") ? Number(s.osVal) : null;
  var legs = _epLegs(s).slice(0, 3);
  if (!legs.length) return null;
  var max = null;
  for (var i = 0; i < legs.length; i++) {
    var h = legs[i].h;
    if (h != null && (max == null || h > max)) max = h;
  }
  return max;
}
// OS1〜5の最高値（×打ち切り版・ユーザー仕様 2026-06-24／2026-07-25にOS1〜3→OS1〜5へ拡張）: 各足を「算入してから」、到達期待度×/H期待度×/損切り済の足でそこまで含めて打ち切る（その足以降は除外）。EP足は打ち切り対象外。
// _elOsMaxFiltered（×足は算入せず除外）と違い、×になった足自身の高値は含める＝「×になった所までの最高値」＝手じまい足の間はまだ保有していた分（ユーザー確定 2026-07-25「含める」）。OS欄「実現最高」の（）外に出す値。
// 2026-07-25 OS4・OS5（H1/H2枠）まで見るよう拡張: ユーザー指摘「最高OS値は手じまいまでの最高値ではないの？」＝EPがOS2/OS3にずれた記録では手じまい足(H1/H2)がOS4/OS5に来るため高値が抜けていた。
// EPがOS1の記録はOS1〜3＝EP/H1/H2なので従来と同値。打ち切り規則は不変＝期待度×より後ろの足は拡張後も入らない。**分析用の_elOsMaxAll/_elOsMaxFiltered（OS1〜3・母数の定義）は不変**＝この関数は表示専用（_epOsMaxChainNodeのみが使用）。
function _elOsMaxCapped(s, alpha) {
  if (!s) return null;
  if (!_epIsV2(s)) return (s.osVal != null && s.osVal !== "") ? Number(s.osVal) : null;
  var a = (alpha != null) ? alpha : _epOwnAlpha(s);
  var legs = _epLegs(s);   // 2026-07-25 slice(0,3)を撤去＝OS4・OS5（H1/H2枠）も対象。_epNextExpAt(s,x)の有効域はx=0〜3なので i-1 は最大3で範囲内
  if (!legs.length) return null;
  var epIdx = -1; var _r = _epResolve(s, a); if (_r) epIdx = _r.epIdx;
  var _cut = function(e) { return e === "×" || e === "損切り済"; };            // 待ち足(EP前)用＝明示×のみ（_epResolve.xBefore と同基準）
  var _cutHold = function(e) { return e === "×" || e === "損切り済" || !e; };   // 保有足(EP以降)用＝未設定も降りる。下の「_elRideVals.mxと常に一致する」を未設定でも成立させる 2026-07-29
  var max = null;
  for (var i = 0; i < legs.length; i++) {
    var o = legs[i];
    // 2026-07-25b 修正: EP以降の保有足は「その足を保有したか」を**算入の前に**判定する。
    //   _epNextExpAt(s, i-1)＝足i-1の引けで下した『足iへ継続するか』の判断（2026-07-06の次足期待度統一）なので、×＝足iは保有していない＝実現最高に入れてはいけない。
    //   旧実装は「算入してから打ち切り」で降りた次の足を1本ぶん含んでいた（OS1〜3スライス時代はEP=OS1の記録で表に出なかったが、2026-07-25のOS1〜5拡張で露見:
    //   高値5/7/7・次○→次○→次×・OS4高値9 の記録が実現最高9＝保有していない足の高値を表示した）。これで _elRideVals.mx（実現到達）と常に一致する。
    if (epIdx >= 0 && i > epIdx && _cutHold(_epNextExpAt(s, i - 1))) break;
    if (o.h != null && (max == null || o.h > max)) max = o.h;
    if (i === epIdx) continue;
    if (epIdx >= 0 && i > epIdx) continue;   // 保有足の打ち切りは算入前に済ませた
    var exp = (epIdx >= 0) ? _epNextExpAt(s, i) : o.exp;   // 待ち足(EP前)/EP未成立は従来どおり（算入してから打ち切り）
    if (_cut(exp)) break;
  }
  return max;
}
// 損切りラインに触れても、その足の次足期待度が○なら持ち続ける 2026-10-14（ユーザー指示。**新規記録のみ**＝既存記録は従来どおり）。
//   対象は signal.stopHold===true の記録（新規保存時に付く・既存記録には無い＝従来の「触れた足の終値で撤退」のまま）。
//   absIdx＝足の絶対index（0=OS1）。次足期待度(_epNextExpAt)が有効なのは0〜3（OS5には次足が無い＝触れたらそこで撤退）。○のみ継続扱い（△は従来どおり撤退）。
//   損切りの判定を持つ全リーフ（_epHoldLadder/_elDynResult/_elWinBucket/_elDynHold/_elPlanIsStop/_elHoldIsStop/_elHoldIsStop2/_elHoldIsStopAt/_elHoldFinalParts/_elRideVals/明細スタック）が
//   「(高値−α)≧損切り値」にこれを足す＝どこで撤退するかの正本(_elRideVals・_elHoldFinalParts)が同じ結果になる。継続したあとの撤退足は従来どおり期待度(×/損切り済/未設定)か次の損切り足で決まる。
// 2026-11-16 損切りの概念を撤去（ユーザー指示）＝ラインに触れても常に持ち続ける＝この関数を見る全ての損切り判定が成立しない。手じまいは期待度だけで決まる。
function _elStopHold(s, absIdx) { return true; }
// 損切りラインに最初に触れる足（絶対レグindex 0..3）。採用α=記録自身のα。EP未達/×見送り/v2以外は-1。
// 既存記録の「損切り足の次足期待度」を×に寄せる既定値（フォーム編集ロード・migrateData _migStopHoldDefault）の判定源。
function _elStopBarIdx(s, cut) {
  return -1;   // 2026-11-16 損切り撤去
  if (!s || !_epIsV2(s)) return -1;
  var a = _epOwnAlpha(s); if (a == null || isNaN(a)) return -1;
  var r = _epResolve(s, a); if (!r || r.epIdx < 0 || r.judge !== "ok") return -1;
  if (_epIsTriEntry(s, a)) return -1;   // △確信度エントリー（EPは参考扱い）は対象外＝（）内の参考額が変わらないように
  var legs = _epLegs(_epCeView(s, a)), c = cut != null ? Number(cut) : 15;   // 確定足エントリーは約定値基準
  for (var i = r.epIdx; i <= 3 && i < legs.length; i++) { var h = legs[i] && legs[i].h; if (h != null && (h - a) >= c) return i; }
  return -1;
}
// EP→以降の足を順にホールドした場合の損益ラダー（OS1〜5対応）。各足で「ここで手仕舞いした損益」と損切り発生を返す。
// 損切り: EP以降で高値−α≧cutに達した最初の足。以降は損切り額で固定。未達の足は確定値で手仕舞い損益(α−確定値)*100。
// 返り値 {epIdx, items:[{idx,depth,role,leg,pnl,isStop,afterStop}], stopDepth(-1=損切りなし), maxPnl, maxDepth, finalPnl}。
// E成立(judge"ok")のv2記録のみ。×見送り/未達/旧記録はnull。
function _epHoldLadder(s, alpha, cutLine) {
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (!_epIsV2(s) || alpha == null) return null;
  var r = _epResolve(s, alpha);
  if (!r || r.epIdx < 0 || r.judge !== "ok") return null;
  var legs = _epLegs(s), cut = cutLine != null ? cutLine : 15;
  var items = [], stopDepth = -1, stopPnl = null, maxPnl = null, maxDepth = 0, finalPnl = null;
  for (var i = r.epIdx; i < legs.length; i++) {
    var lg = legs[i], depth = i - r.epIdx;
    // 2026-07-27 損切り方式の変更（ユーザー決定）: 損切り値に触れた「瞬間」で切るのをやめ、
    // 触れた足はその足の確定値(終値)まで持って撤退する。高値は撤退のトリガーであって約定値ではないので、
    // 損益は他の足と同じ (α−終値)×100株。終値が利益側に戻っていれば利益で撤退＝損切りではない
    // （損切りかどうかの判定は _elRideVals.stoppedLoss / _elIsStopFinal 側）。
    if (stopDepth < 0 && lg.h != null && (lg.h - alpha) >= cut && !_elStopHold(s, i)) {
      stopDepth = depth;
      stopPnl = (lg.c != null) ? Math.round((alpha - lg.c) * 100) : null;
    }
    var pnl = (stopDepth >= 0) ? stopPnl : ((lg.c != null) ? Math.round((alpha - lg.c) * 100) : null);
    items.push({ idx: i, depth: depth, role: depth === 0 ? "EP" : ("H" + depth), leg: lg, pnl: pnl, isStop: stopDepth === depth, afterStop: stopDepth >= 0 && stopDepth < depth });
    if (pnl != null) { finalPnl = pnl; if (maxPnl == null || pnl > maxPnl) { maxPnl = pnl; maxDepth = depth; } }
  }
  // 撤退済みなら想定損益は撤退足の確定値で固定する。旧実装は高値から必ず算出できたので暗黙に成立していたが、
  // 終値ベースでは撤退足に終値が無いと null になり、明示しないと撤退前の含み益が最終値として残ってしまう。
  if (stopDepth >= 0) finalPnl = stopPnl;
  // 2026-07-29 旧方式（ラインに触れた瞬間に約定）の損益 stopLinePnl と、その算出用の stopHigh を撤去。
  // 方式変更（2026-07-27）の効果検証が済み、比較列も落としたため保持する理由がなくなった。
  return { epIdx: r.epIdx, items: items, stopDepth: stopDepth, stopPnl: stopPnl, maxPnl: maxPnl, maxDepth: maxDepth, finalPnl: finalPnl };
}
// 損切りタブ「保有なら」2026-07-13（ユーザー承認①）: 損切りしなかった場合の損益を実運用ルール
// 「確定値が前の足より悪化（上昇）したらその足の確定値で手仕舞い・悪化しなければ最後の足まで保有」で計算。
// 旧: _epHoldLadder(s,α,BIG).finalPnl＝無条件で最後の足まで保有（悪化後の戻りを取ったことになり実態より良く出る）。
// 比較は確定値(c)が入っている足同士（cなしの足はスキップ）。E成立(judge ok)以外はnull。
function _elRuleHoldPnl(s, alpha) {
  var L = _epHoldLadder(s, alpha, 99999);
  if (!L || !L.items || !L.items.length) return null;
  var prevC = null, last = null;
  for (var i = 0; i < L.items.length; i++) {
    var it = L.items[i], c = it.leg ? it.leg.c : null;
    if (it.pnl != null) last = it.pnl;
    if (c == null) continue;
    if (i > 0 && prevC != null && c > prevC) return it.pnl != null ? it.pnl : last;
    prevC = c;
  }
  return last;
}
function _elDynResult(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去（旧記録の経路も含めライン判定を無効化）
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (_epIsV2(s) && alpha != null) {
    var _rv2 = _epResolve(s, alpha);
    if (_rv2) {
      if (_rv2.judge !== "ok") return "miss";
      // 2026-07-29 終値撤退方式(2026-07-27 cacf2f5)へ追従。旧実装はEP足の高値が損切りラインに触れた時点で
      //   無条件に "ng" を返し、下の終値判定に到達しなかった＝「触れたら必ず負け」＝ラインで約定する前提のまま
      //   （cacf2f5 の移行対象リストからこの関数が漏れていた）。終値撤退方式では触れた足の終値で撤退するので、
      //   終値が利益側に戻っていれば勝ち。判定順を入れ替えて終値を優先する。
      //   終値が不明なときだけライン接触の事実を優先して負けへ倒す＝_elRideVals.stoppedLoss(app-05.js) の
      //   「exitC==null ならライン接触を優先」と同じ倒し方で、保守側の挙動は維持する。
      if (_rv2.ep.c != null) return _rv2.ep.c < alpha ? "ok" : _rv2.ep.c === alpha ? "draw" : "ng";
      if ((_rv2.ep.h - alpha) >= cutLine && !_elStopHold(s, _rv2.epIdx)) return "ng";
      return s.result;
    }
  }
  if (alpha != null && s.osVal != null && Number(s.osVal) >= 0) {
    var dv = Number(s.osVal) - alpha;
    if (dv < 0) return "miss";
    if (dv >= cutLine) return "ng";
    if (s.osConfVal != null && s.osConfVal !== "") {
      var cf = s.osConfSign === "+" ? Number(s.osConfVal) : s.osConfSign === "-" ? -Number(s.osConfVal) : 0;
      return cf < alpha ? "ok" : cf === alpha ? "draw" : "ng";
    }
  }
  return s.result;
}
// 〇△×の「×の前まで乗る」で各記録の勝敗内訳を返す。返り値: "miss"|"stop"|"loss"|"even"|"win"|"tri"(△が絡む勝ち)。
// ×/損切り済の足の手前まで乗り(○/△/未設定は乗る)、到達点の確定値損益と△有無で振り分ける。EP前の到達△も「△が絡む」に含める。
function _elWinBucket(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去（旧記録の経路も含めライン判定を無効化）
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  var base = _elDynResult(s, alpha, cutLine);
  if (base === "miss") return "miss";
  var cut = cutLine != null ? cutLine : 15;
  if (!_epIsV2(s) || alpha == null) {
    if (base === "draw") return "even";
    if (base === "ng") return "loss";
    return "win";
  }
  var r = _epResolve(s, alpha);
  if (!r || r.judge !== "ok" || r.epIdx < 0) {
    if (base === "draw") return "even";
    if (base === "ng") return _elPlanIsStop(s, alpha, cut) ? "stop" : "loss";
    return "win";
  }
  var legs = _epLegs(s);
  var epIdx = r.epIdx;
  // 2026-07-29 未設定も「降りる」側へ（正本 _cutExp＝_elRideVals内／_elHoldFinalParts:4890 の
  //   「×/損切り済/未設定＝ここで手じまい」と同規約）。この _cut は下の i !== epIdx＝EP以降の保有足でしか
  //   使わないので、EP前の待ち足（_epResolve.xBefore＝明示×のみ）の扱いは変わらない。
  var _cut = function(e) { return e === "×" || e === "損切り済" || !e; };
  var hasTri = false, i;
  for (i = 0; i < epIdx; i++) { if (_epNextExpAt(s, i) === "△") hasTri = true; }   // 次足期待度（採用αでは=legs[i].exp）2026-07-06e
  var exitC = null, stopped = false;
  for (i = epIdx; i < legs.length; i++) {
    var o = legs[i];
    if (i !== epIdx) {
      var exp = _epNextExpAt(s, i - 1);   // 足iの保有＝足i-1の引けの次足期待度（採用αでは従来と同値）2026-07-06e
      if (_cut(exp)) break;
      if (exp === "△") hasTri = true;
    }
    // 2026-07-27 終値撤退方式: ラインに触れた足はその足の確定値で撤退＝その終値を到達点として採用してから抜ける。
    // 旧実装は終値を採らずに break し無条件で "stop" を返していた（＝触れたら必ず損切り扱い）。
    if (o.h != null && (o.h - alpha) >= cut && !_elStopHold(s, i)) { stopped = true; if (o.c != null) exitC = o.c; break; }
    if (o.c != null) exitC = o.c;
  }
  if (stopped && exitC == null) return "stop";   // 撤退足の終値が無く損益を出せない＝ライン接触の事実を優先
  if (exitC == null) { if (base === "draw") return "even"; if (base === "ng") return "loss"; return hasTri ? "tri" : "win"; }
  var pnl = Math.round((alpha - exitC) * 100);
  if (pnl < 0) return stopped ? "stop" : "loss";   // 損で撤退＝損切り。利益/同値で撤退なら下の win/even 側へ落とす
  if (pnl === 0) return "even";
  return hasTri ? "tri" : "win";
}
function _elDynPlanned(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去（旧記録の経路も含めライン判定を無効化）
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (_epIsV2(s) && alpha != null) {
    var _rp2 = _epResolve(s, alpha);
    if (_rp2) {
      if (_rp2.judge !== "ok") return 0;
      // 2026-07-27 終値撤退方式: EP足でラインに触れてもEP足の終値で撤退するので、
      // 損切りの有無にかかわらずEP足の確定値。旧実装の -(高値−α)×100 分岐は廃止。
      return _rp2.ep.c != null ? Math.round((alpha - _rp2.ep.c) * 100) : _elSignedVal(s.plannedPnl, s.plannedPnlSign);
    }
  }
  var pp = _elSignedVal(s.plannedPnl, s.plannedPnlSign);
  if (alpha != null && s.osVal != null) {
    var cf = s.osConfVal != null ? (s.osConfSign === "-" ? -(Number(s.osConfVal)) : Number(s.osConfVal)) : null;
    var df = Number(s.osVal) - alpha;
    var pD = df < 0 ? 0 : df >= cutLine ? -Math.round(df * 100) : (cf != null ? Math.round((alpha - cf) * 100) : null);
    if (pD != null) pp = pD;
  }
  return pp;
}
function _elDynHold(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (_epIsV2(s) && alpha != null) {
    var _rh2 = _epResolve(s, alpha);
    if (_rh2) {
      if (_rh2.judge !== "ok") return null;
      var _h1l = _rh2.h1;
      // 2026-07-27 終値撤退方式: EP足でラインに触れたらEP足の終値で撤退＝H1へは進まない。
      // H1足はラインに触れても触れなくても「H1の終値」なので、旧実装のH1損切り分岐は最終行に吸収される。
      // 旧実装はH1の損切りを先に見ていたためEP足で撤退済みでもH1の損失を返していた（順序も同時に是正）。
      if (_rh2.ep.h != null && (_rh2.ep.h - alpha) >= cutLine && !_elStopHold(s, _rh2.epIdx)) return _rh2.ep.c != null ? Math.round((alpha - _rh2.ep.c) * 100) : null;
      return (_h1l && _h1l.c != null) ? Math.round((alpha - _h1l.c) * 100) : null;
    }
  }
  if (alpha == null) return _elSignedVal(s.holdPnl, s.holdPnlSign);
  if (s.osVal != null && alpha > Number(s.osVal)) {
    if (!(s.holdHighSign === "-" && s.holdHighVal != null && Number(s.holdHighVal) >= alpha)) return null;
  }
  // 以下は旧記録(非v2)のパス。足ごとの確定値(終値)を持たないので終値撤退方式は適用できず、
  // 2026-07-27 の方式変更後も旧来のライン基準(-(高値−α)×100)のまま。旧記録は集計対象外なので実害はない。
  var hp, done = false;
  if (s.holdHighSign === "-" && s.holdHighVal != null) {
    var hhE = Number(s.holdHighVal) - alpha;
    if (hhE >= cutLine) { hp = -Math.round(hhE * 100); done = true; }
  }
  if (!done && s.osVal != null && (Number(s.osVal) - alpha) >= cutLine) { hp = -Math.round((Number(s.osVal) - alpha) * 100); done = true; }
  if (!done) {
    if (s.holdWidth != null) { var _hwS0 = s.holdWidthSign === "+" ? Number(s.holdWidth) : s.holdWidthSign === "-" ? -Number(s.holdWidth) : 0; hp = Math.round((alpha + _hwS0) * 100); }
    else if (s.holdOsConf != null) { hp = Math.round((alpha + (alpha - Number(s.holdOsConf))) * 100); }
    else { hp = _elSignedVal(s.holdPnl, s.holdPnlSign); }
  }
  return hp;
}
// 値幅/確定値ベースのホールド損益（損切りルール・miss判定なし）。
function _elHoldWidthPnl(s, alpha) {
  if (s.holdWidth != null) { var _hwS0 = s.holdWidthSign === "+" ? Number(s.holdWidth) : s.holdWidthSign === "-" ? -Number(s.holdWidth) : 0; return Math.round((alpha + _hwS0) * 100); }
  if (s.holdOsConf != null) return Math.round((alpha + (alpha - Number(s.holdOsConf))) * 100);
  return _elSignedVal(s.holdPnl, s.holdPnlSign);
}
// 損切りルールを適用しないホールド損益（値幅/確定値ベースのみ）。H2で想定/H1が既に損切りの場合に使用。
function _elDynHoldNoStop(s, alpha) {
  if (alpha == null) return _elSignedVal(s.holdPnl, s.holdPnlSign);
  if (s.osVal != null && alpha > Number(s.osVal)) {
    if (!(s.holdHighSign === "-" && s.holdHighVal != null && Number(s.holdHighVal) >= alpha)) return null;
  }
  return _elHoldWidthPnl(s, alpha);
}

function _elPlanIsStop(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去（旧記録の経路も含めライン判定を無効化）
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (_epIsV2(s)) {
    if (alpha == null) return false;
    var _rs2 = _epResolve(s, alpha);
    return !!(_rs2 && _rs2.judge === "ok" && (_rs2.ep.h - alpha) >= (cutLine != null ? cutLine : 15) && !_elStopHold(s, _rs2.epIdx));
  }
  return alpha != null && s.osVal != null && (Number(s.osVal) - alpha) >= (cutLine != null ? cutLine : 15);
}
function _elHoldIsStop(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去（旧記録の経路も含めライン判定を無効化）
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (alpha == null) return false;
  var _cl = cutLine != null ? cutLine : 15;
  if (_epIsV2(s)) {
    var _rt2 = _epResolve(s, alpha);
    if (!_rt2 || _rt2.judge !== "ok") return false;
    if ((_rt2.ep.h - alpha) >= _cl && !_elStopHold(s, _rt2.epIdx)) return true;
    if (_rt2.h1 && _rt2.h1.h != null && (_rt2.h1.h - alpha) >= _cl && !_elStopHold(s, _rt2.epIdx + 1)) return true;
    return false;
  }
  if (s.holdHighSign === "-" && s.holdHighVal != null && (Number(s.holdHighVal) - alpha) >= _cl) return true;
  if (s.osVal != null && (Number(s.osVal) - alpha) >= _cl) return true;
  return false;
}
// 理想α値: 候補(0〜50円・1円刻み)のうち損切りにならず「EP損益＋H1結果損益」の合計が最大の値。
// 該当が無ければ全候補中で合計が最大(=一番マシ)の値。同点は小さいα優先。本日/今週の損益データ表のαシミュ用。
// 2026-06-21: 5円刻み(0/5/10/15/20)→1円刻み(0〜50)へ精密化＝理想α表(_elIdealAlphaTableV2)/一括ボタンが1円単位に。※記録帳の「推奨基本α」分析は別系統＝_EL_BASE_ALPHAS(5〜20)。
var _EL_IDEAL_ALPHAS = (function() { var _a = []; for (var _i = 0; _i <= 50; _i++) _a.push(_i); return _a; })();
function _elIdealAlpha(s, cutLine) {
  if (!s) return null;
  var _cl = cutLine != null ? cutLine : 15;
  var best = null, fallback = null;
  _EL_IDEAL_ALPHAS.forEach(function(a) {
    var _pl = _elDynPlanned(s, a, _cl);
    var _hd = _elDynHold(s, a, _cl);
    var _pf = (_pl != null ? _pl : 0) + (_hd != null ? _hd : 0);
    if (fallback == null || _pf > fallback.p) fallback = { a: a, p: _pf };
    if (!_elHoldIsStop(s, a, _cl) && _pf > 0 && (best == null || _pf > best.p)) best = { a: a, p: _pf };
  });
  return best ? best.a : (fallback ? fallback.a : null);
}
// 理想損切り値: 候補(10/15/20)のうち損切りにならない(=_elIsStopFinalがfalse)最小の値。
// 回避できる値が無ければ（全部損切り）最小の10。alphaは現在の採用α(シミュ含む)を渡す。本日/今週の損切り値シミュ用。
// 2026-07-29 判定を _elHoldIsStop（H1足がラインに触れたか）から _elIsStopFinal（手じまいまでに触れて、
//   その足の終値が損側だったか＝終値撤退方式）へ変更。旧実装は①H1足しか見ないためEP足や3段目以降の損切りを
//   見落とす ②「触れた＝損切り」の旧定義なので、終値が利益側に戻って損切りにならない値まで「回避不可」と
//   誤判定する、の2点で新方式とズレていた。損切りの上振れセクションは avoidCut を _elIsStopFinal で再検証
//   しているため、ここが旧基準だと「本当は回避できた損切り値」を返せず回避件数が過少に出ていた。
var _EL_IDEAL_CUTS = [10, 15, 20];
function _elIdealCut(s, alpha) {
  if (!s) return null;
  for (var i = 0; i < _EL_IDEAL_CUTS.length; i++) {
    if (!_elIsStopFinal(s, alpha, _EL_IDEAL_CUTS[i])) return _EL_IDEAL_CUTS[i];
  }
  return _EL_IDEAL_CUTS[0];
}
// === H2（Hold2）: 既存hold*ロジックを流用するための仮想signalと描画ヘルパー ===
// hold2*フィールドをhold*の名前にマッピングした仮想signalを返す（osValは共通なので元のまま）。
function _h2sig(s) {
  return {
    osVal: s.osVal,
    plannedPnl: s.plannedPnl, plannedPnlSign: s.plannedPnlSign, result: s.result,
    osConfVal: s.osConfVal, osConfSign: s.osConfSign,
    holdHighSign: s.hold2HighSign, holdHighVal: s.hold2HighVal,
    holdWidthSign: s.hold2WidthSign, holdWidth: s.hold2Width,
    holdOsConf: s.hold2OsConf,
    holdPnl: s.hold2Pnl, holdPnlSign: s.hold2PnlSign,
    holdProfit: s.hold2Profit
  };
}
// 表示用の仮想hold-signal: v2/v3記録はαで解決したH1/H2レグ（EPの次・その次の足）の値を
// hold*フィールド名（符号規約: "+"=↓負・"-"=↑正）に詰めて返す＝H明細表示が役割に追従する。
// 判断データ（holdExp/holdProfit等）は役割に紐付くのでそのままコピー。旧記録は従来どおりs/_h2sig(s)。
// 2026-07-25 depth引数を追加（3以上＝H3/H4行の足）。未指定は従来どおり isH2 で1/2＝**depth<=2は完全に不変**。
function _epHoldView(s, alpha, isH2, depth) {
  var base = isH2 ? _h2sig(s) : s;
  if (!_epIsV2(s)) return base;
  var _r = _epResolve(s, alpha != null ? alpha : _epOwnAlpha(s));
  var _dv = (depth != null) ? depth : (isH2 ? 2 : 1);
  var leg = _r ? ((_dv === 1) ? _r.h1 : (_dv === 2) ? _r.h2 : ((_r.epIdx >= 0) ? (_r.legs[_r.epIdx + _dv] || null) : null)) : null;
  var v = Object.assign({}, base);
  v.holdHighVal = (leg && leg.h != null) ? Math.abs(leg.h) : null;
  v.holdHighSign = (leg && leg.h != null) ? (leg.h < 0 ? "+" : leg.h > 0 ? "-" : null) : null;
  v.holdWidth = (leg && leg.c != null) ? Math.abs(leg.c) : null;
  v.holdWidthSign = (leg && leg.c != null) ? (leg.c < 0 ? "+" : leg.c > 0 ? "-" : null) : null;
  v.holdOsConf = null;
  return v;
}
function _elDynHold2(s, alpha, cutLine) {
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (_epIsV2(s) && alpha != null) {
    var _r22 = _epResolve(s, alpha);
    if (!_r22 || _r22.judge !== "ok") return null;
    var _h2l = _r22.h2;
    if (!_h2l) return null;
    // 2026-07-27 終値撤退方式: H2足でラインに触れてもH2の終値で撤退するので、
    // 「EP/H1で既に損切り済み（＝確定値ベース）」「H2で損切り」「無事」の3分岐が全てH2の終値に一致する。
    return _h2l.c != null ? Math.round((alpha - _h2l.c) * 100) : null;
  }
  // EP損益またはH1で既に損切りの場合、H2には損切りルールを適用せず値幅から算出（損益変化はH1損益との純粋比較）。
  if (alpha != null && _elHoldIsStop(s, alpha, cutLine)) return _elDynHoldNoStop(_h2sig(s), alpha);
  var _h2s = _h2sig(s);
  // miss(OS<α)でも、H1の高値がα到達ならH2は自身がα未達でも結果を算出（H1でエントリー成立とみなす）。
  if (alpha != null && s.osVal != null && alpha > Number(s.osVal)
      && !(_h2s.holdHighSign === "-" && _h2s.holdHighVal != null && Number(_h2s.holdHighVal) >= alpha)
      && (s.holdHighSign === "-" && s.holdHighVal != null && Number(s.holdHighVal) >= alpha)) {
    return _elHoldWidthPnl(_h2s, alpha);
  }
  return _elDynHold(_h2s, alpha, cutLine);
}
// 【損切り判定の単一源】手じまいまでに損切りしたか＝**想定損益と同じ基準** 2026-07-25d。
// 旧＝`_elPlanIsStop || _elHoldIsStop || _elHoldIsStop2` は「EP/H1/H2の足のどれかが損切り値に触れたか」で、
//   **手じまいより後の足で触れた場合も損切りに数えていた**（ユーザー指摘の実例: 次×でH1で降りたのに、その先のOS3の高値が損切り値を超えていたため損切り1件になっていた）。
// 判定は_elRideVals＝「期待度の手じまい足」と「損切り足」の早い方（表示側は2026-07-16に修正済み・ここで集計側も同じ源に統一）。
// E成立v2以外（旧記録/×見送り/E未達）は従来式へフォールバック＝挙動不変。**損切り件数・損切り率は必ずこの関数を使う**。
function _elIsStopFinal(s, alpha, cutLine) {
  if (!s || alpha == null) return false;
  // 2026-07-27 終値撤退方式: ライン接触(stopped)ではなく「損で撤退したか(stoppedLoss)」が損切り。
  // ここが損切り率・実現結果ラベル・推奨α/推奨損切り値のゲートの単一源（isStop系は全てこの関数を見ている）。
  if (_epIsV2(s)) { var v = _elRideVals(s, alpha, cutLine); if (v) return !!v.stoppedLoss; }
  return _elPlanIsStop(s, alpha, cutLine) || _elHoldIsStop(s, alpha, cutLine)
    || (_elHas2Data(s, alpha) && !_elH2Miss(s, alpha) && _elHoldIsStop2(s, alpha, cutLine));
}
function _elHoldIsStop2(s, alpha, cutLine) {
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (_epIsV2(s)) {
    if (alpha == null) return false;
    var _r32 = _epResolve(s, alpha);
    return !!(_r32 && _r32.judge === "ok" && _r32.h2 && _r32.h2.h != null && (_r32.h2.h - alpha) >= (cutLine != null ? cutLine : 15) && !_elStopHold(s, _r32.epIdx + 2));
  }
  return _elHoldIsStop(_h2sig(s), alpha, cutLine);
}
function _elHas2Data(s, alpha) {
  if (!s) return false;
  // v2/v3はH2=αで解決したレグ（EPの2本後）の有無で判定（alpha省略時は採用α）。
  if (_epIsV2(s)) {
    var _r = _epResolve(s, alpha != null ? alpha : _epOwnAlpha(s));
    return !!(_r && _r.h2 && (_r.h2.h != null || _r.h2.c != null));
  }
  return !!(s.hold2HighVal != null || s.hold2Width != null || s.hold2OsConf != null || s.hold2Pnl != null);
}
// ===== 手じまいまで（H2固定→N段カスケード）2026-07-25 =====
// ユーザー要望「想定損益欄、H2までにするのではなく手じまいまでにできる？」。旧モデルは EP→H1→H2 の2段固定で、
// EPがOS1/OS2の記録は次足期待度が○のまま続いても H2（EPの2本後）で打ち切っていた。フォームは nextExp1〜4（保有判断4回ぶん）と
// OS1〜OS5 を保存済みなので、○が続く限り最後の足まで伸ばせる。**EPがOS3の記録は上限2＝従来と完全に同じ**。
// depth d ＝ EPから d 本後の足（0=EP足）。足iの保有判断は _epNextExpAt(s, i-1)（有効域 x=0〜3）。
// 手じまい深さの上限: 足数と _epNextExpAt の有効域の両方で決まる（epIdx=0かつOS5まである記録で最大4）。非v2/α無しは従来の2。
function _elHoldMaxDepth(s, alpha) {
  if (!s || !_epIsV2(s) || alpha == null) return 2;
  var r = _epResolve(s, alpha);
  if (!r || r.epIdx < 0) return 2;
  return Math.max(0, Math.min(r.legs.length - 1 - r.epIdx, 4 - r.epIdx));
}
// depth d までのどこかで損切りに当たったか。d<=1 は _elHoldIsStop（EP/H1）へ委譲＝従来と同値。
function _elHoldIsStopAt(s, alpha, cutLine, d) {
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (d <= 1) return _elHoldIsStop(s, alpha, cutLine);
  if (!_epIsV2(s) || alpha == null) return false;
  var r = _epResolve(s, alpha);
  if (!r || r.judge !== "ok") return false;
  var cut = cutLine != null ? cutLine : 15;
  for (var k = 0; k <= d; k++) { var lg = r.legs[r.epIdx + k]; if (lg && lg.h != null && (lg.h - alpha) >= cut && !_elStopHold(s, r.epIdx + k)) return true; }
  return false;
}
// depth d で手じまいした場合の損益。d<=1→_elDynHold／d===2→_elDynHold2 に委譲＝従来の正本と完全一致（新規はd>=3のみ）。
// d>=3 の規約は _elDynHold2 と同型: 手前の足で既に損切り済みなら損切りルール非適用（確定値ベース）・この足で損切りなら損切り額。
function _elDynHoldAt(s, alpha, cutLine, d) {
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  if (d <= 1) return _elDynHold(s, alpha, cutLine);
  if (d === 2) return _elDynHold2(s, alpha, cutLine);
  if (!_epIsV2(s) || alpha == null) return null;
  var r = _epResolve(s, alpha);
  if (!r || r.judge !== "ok") return null;
  var lg = r.legs[r.epIdx + d];
  if (!lg) return null;
  // 2026-07-27 終値撤退方式: この足でラインに触れてもその足の終値で撤退するので、
  // 「既に手前の足で損切り済み」「この足で損切り」「無事」の3分岐が全てこの足の終値に一致する。
  return lg.c != null ? Math.round((alpha - lg.c) * 100) : null;
}
// EP損益もH1もE基準未達（OS値<α かつ H1高値もα未達）→ H2は成立せず非表示扱い。
// 表ではH2期待度を「ー」・損益をQ ー円（高値/確定値/α値比はH1と同形式）で表示し、合計には算入しない。フォームの _fH2Hidden と同条件。
function _elH2Miss(s, alpha) {
  if (s != null && _epIsV2(s)) {
    if (alpha == null) return false;
    var _rm2 = _epResolve(s, alpha);
    return !!(_rm2 && _rm2.judge !== "ok");  // 未達・×見送り=集計上ノートレード
  }
  if (alpha == null || s == null || s.osVal == null) return false;
  var _os = Number(s.osVal);
  if (isNaN(_os) || _os < 0 || _os >= alpha) return false;  // 想定がα到達なら対象外
  var _h1ReachedA = (s.holdHighSign === "-" && s.holdHighVal != null && Number(s.holdHighVal) >= alpha);  // H1高値がα到達=H1でエントリー成立
  return !_h1ReachedA;
}
// === 日別集計の「実現結果」「H中最高値」用ヘルパー（採用α基準・取引/銘柄別記録テーブルと同基準）===
// H中最高値（×除く）: OS(H0)〜H2の3記録で出た最高値（水準線比・↑=正/↓=負）。
//  OS値は常に↑(正)。H1/H2高値はholdHighSign/hold2HighSign("+"=↓負・"-"/無=↑正)。
//  ex=期待度×を除いた最高値（H1×ならOSのみ＝H2もその時点で対象外、H1非×でH2×ならOS/H1）、all=×含む3記録の最高値。
function _elHoldMaxHigh(s) {
  if (!s) return { ex: null, all: null };
  if (_epIsV2(s)) {
    // scheme2: 全足(OS1〜H2)の最高値。ex=×宣言したOS足より後の足・H期待度×の足を除外。
    var _lg2 = _epLegs(s);
    var allM2 = null, exM2 = null, xSeen2 = false;
    _lg2.forEach(function(o) {
      var isOsLeg = o.role.charAt(0) === "o";
      if (o.h != null) {
        if (allM2 == null || o.h > allM2) allM2 = o.h;
        var exOk2 = !xSeen2
          && !(o.role === "h1" && s.holdExp === "×")
          && !(o.role === "h2" && (s.holdExp === "×" || s.hold2Exp === "×"));
        if (exOk2 && (exM2 == null || o.h > exM2)) exM2 = o.h;
      }
      if (isOsLeg && o.exp === "×") xSeen2 = true;
    });
    return { ex: exM2, all: allM2 };
  }
  var vals = [];
  if (s.osVal != null && s.osVal !== "") vals.push({ v: Number(s.osVal), exOk: true });  // OS=常に↑(正)
  var _h1x = (s.holdExp === "×");
  if (s.holdHighVal != null && s.holdHighVal !== "") vals.push({ v: s.holdHighSign === "+" ? -Number(s.holdHighVal) : Number(s.holdHighVal), exOk: !_h1x });
  var _h2x = _h1x || (s.hold2Exp === "×");  // H1×ならH2はその時点で対象外
  if (s.hold2HighVal != null && s.hold2HighVal !== "") vals.push({ v: s.hold2HighSign === "+" ? -Number(s.hold2HighVal) : Number(s.hold2HighVal), exOk: !_h2x });
  if (!vals.length) return { ex: null, all: null };
  var allMax = null, exMax = null;
  vals.forEach(function(o) { if (allMax == null || o.v > allMax) allMax = o.v; if (o.exOk && (exMax == null || o.v > exMax)) exMax = o.v; });
  return { ex: exMax, all: allMax };
}
function _elHighNode(v, key) {
  if (v == null) return null;
  if (v === 0) return React.createElement("span", { key: key, style: { color: "#888", fontVariantNumeric: "tabular-nums" } }, "0");
  var up = v > 0, abs = Math.abs(v);
  return React.createElement("span", { key: key, style: { fontVariantNumeric: "tabular-nums", color: _vcol(abs, up), fontWeight: abs >= 10 ? 700 : 600 } }, (up ? "↑" : "↓") + abs);
}
// H中最高値セル: 「↑18（↑42）」。括弧内=×含む最高値（exと異なる時のみ併記）。
function _elHoldMaxHighCell(s) {
  var m = _elHoldMaxHigh(s);
  if (m.ex == null && m.all == null) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  if (m.all != null && m.all !== m.ex) {
    return React.createElement("span", { style: { whiteSpace: "nowrap", display: "inline-flex", alignItems: "center" } },
      _elHighNode(m.ex, "ex"),
      React.createElement("span", { style: { color: "#9CA3AF", marginLeft: 1 } }, "（"), _elHighNode(m.all, "all"), React.createElement("span", { style: { color: "#9CA3AF" } }, "）"));
  }
  return _elHighNode(m.ex != null ? m.ex : m.all, "ex");
}
// 実現結果: "miss"(E未達=OS・H1ともα未達でノートレード) / "stop"(想定orH1orH2で損切り) / "profit" / "loss" / "zero" / null。
// 利益/損失は結果損益（H2データあり＆H2成立ならH2、無ければH1）で判定。
// 2026-07-25b: 手じまいがH2より後まで伸びた記録は「手じまい足の損益」で判定し、H2より後の損切りも"stop"に含める
//   （想定損益_elHoldFinalParts・保有時間_elRideVals と同じ手じまい足に揃える）。**exitD<=2の記録は従来と完全に同一**。
function _elRealizedOutcome(s, alpha, cutLine) {
  if (!s) return null;
  if (_epIsV2(s) && alpha != null) {
    var _ro2 = _epResolve(s, alpha);
    if (_ro2 && _ro2.judge === "x") return "x";  // ×宣言後の到達=見送り（参考）
  }
  if (_elH2Miss(s, alpha)) return "miss";
  var _rvO = (_epIsV2(s) && alpha != null) ? _elRideVals(s, alpha, cutLine) : null;   // 手じまい足（利益/損失の判定足）2026-07-25b
  if (_elIsStopFinal(s, alpha, cutLine)) return "stop";   // 2026-07-25d 損切りは想定損益と同じ基準（手じまいより後の足の損切りは数えない）
  var res = (_elHas2Data(s, alpha) && !_elH2Miss(s, alpha)) ? _elDynHold2(s, alpha, cutLine) : _elDynHold(s, alpha, cutLine);
  if (_rvO && _rvO.exitD >= 3) { var _resN = _elDynHoldAt(s, alpha, cutLine, _rvO.exitD); if (_resN != null) res = _resN; }   // 手じまいがH2より後＝その足の損益で利益/損失を判定 2026-07-25b
  if (res == null) return null;
  return res > 0 ? "profit" : res < 0 ? "loss" : "zero";
}
function _elOutcomeCell(s, alpha, cutLine) {
  var o = _elRealizedOutcome(s, alpha, cutLine);
  if (o === "x") return React.createElement("span", { style: { color: "#1E8449", fontSize: 10, fontWeight: 700 } }, "×見送り");
  if (o === "miss") return React.createElement("span", { style: { color: "#7C3AED", fontSize: 10, fontWeight: 700 } }, "E未達");
  if (o === "stop") return React.createElement("span", { style: { display: "inline-block", padding: "1px 6px", borderRadius: 5, fontSize: 10, fontWeight: 700, color: "#fff", background: "#1E8449", whiteSpace: "nowrap" } }, "損切り");
  if (o === "profit") return React.createElement("span", { style: { color: "#C0392B", fontWeight: 700 } }, "利益");
  if (o === "loss") return React.createElement("span", { style: { color: "#1E8449", fontWeight: 700 } }, "損失");
  if (o === "zero") return React.createElement("span", { style: { color: "#888", fontWeight: 600 } }, "±0");
  return React.createElement("span", { style: { color: "#ccc" } }, "ー");
}
// === EP起算方式: 表のOS/E/EP損益 列セルヘルパー（エントリー記録欄等で使用・旧記録も同形式で表示）===
// 符号付き値ノード（↑=正・↓=負）。
function _epSignedNode(v, key) {
  if (v == null) return React.createElement("span", { key: key, style: { color: "#ccc" } }, "—");
  if (v === 0) return React.createElement("span", { key: key, style: { color: "#888", fontVariantNumeric: "tabular-nums" } }, "0");
  var up = v > 0, abs = Math.abs(v);
  return React.createElement("span", { key: key, style: { fontVariantNumeric: "tabular-nums", color: _vcol(abs, up), fontWeight: abs >= 10 ? 700 : 600 } }, (up ? "↑" : "↓") + abs);
}
// OS欄: 最初の3本（OS枠）の連鎖「8(↑3)→9(↑5)→15(↓2)」。値=高値(確定値)・高値は正なら矢印なし。
// EP=OS1ならH1/H2の足も2・3本目として表示。alphaを渡すとEPになった足の下に「↑EP」を表示（数値と同サイズ・1行）。
// 各足の数値下に期待度（EP前=α到達期待 os1Exp/os2Exp・EP後=H期待 holdExp/hold2Exp）を○△×で表示。
// ×宣言後の到達（judge="x"＝EP足より前のOSで到達期待×）の場合、EP足は「↑EP（×）」と表示。
// 旧記録はOS1のみ（osVal≥αならEPマーカー・期待度は非表示）。
// 表示専用の「生の最高値（OS1〜5・打ち切り無し）」2026-07-25: _epOsMaxChainNodeの（）内に出す値。
// **分析用の_elOsMaxAll（OS1〜3・OS分布/α目安/指値同値判定の母数）とは別物＝あちらは触らない**。（）外の実現最高がOS1〜5になったので（）内も同じ足数に揃える（揃えないと実現＞生になり得る）。
function _epOsMaxRawAll(s) {
  if (!s) return null;
  if (!_epIsV2(s)) return (s.osVal != null && s.osVal !== "") ? Number(s.osVal) : null;
  var legs = _epLegs(s), max = null;
  for (var i = 0; i < legs.length; i++) { var h = legs[i].h; if (h != null && (max == null || h > max)) max = h; }
  return max;
}
// OS欄の右に出す「実現最高」ノード（ユーザー仕様 2026-06-24／2026-07-25に「最高」→「実現最高」へ改名＋OS1〜5へ拡張）。
// （）外＝実現最高＝EP足〜手じまい足（到達期待度×/H期待度×/損切り済の足まで・その足自身の高値は含む）の高値の最大＝_elOsMaxCapped。
// （）内＝打ち切り無しの生の最高値。**打ち切りより後ろに更に高い足がある場合だけ**表示＝例 12（21）。値は水準線比(↑/↓)。
// 改名の理由（ユーザー指摘 2026-07-25「手じまいまでの最高値ではないの？」）: ラベルが「最高」だけだと（）外が実現ベースだと読み取れなかった。分析側の語彙「実現OS」(_elOsMaxFiltered)／「生の最高OS」(_elOsMaxAll)と揃えた。
// ※「実現最高」は×になった足自身の高値を含む／分析の「実現OS」は含まない＝1足ぶん定義が違う（ユーザー確定 2026-07-25＝表示は含める側を維持）。
function _epOsMaxChainNode(s, alpha) {
  var raw = _epOsMaxRawAll(s);
  if (raw == null) return null;
  var capped = _elOsMaxCapped(s, alpha);
  if (capped == null) capped = raw;
  var _fmt = function(v) { return React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", fontWeight: 800, color: _vcol(Math.abs(v), v >= 0) } }, (v < 0 ? "↓" : "") + Math.abs(v)); };
  var inner = (raw > capped)
    ? React.createElement(React.Fragment, null, _fmt(capped), React.createElement("span", { style: { color: "#9CA3AF" } }, "（"), _fmt(raw), React.createElement("span", { style: { color: "#9CA3AF" } }, "）"))
    : _fmt(raw);
  return React.createElement("span", { title: "実現最高＝EP足〜手じまい足（到達期待度×／H期待度×／損切りの足まで・その足自身の高値も含む）の高値の最大。OS1〜OS5が対象。（）内＝打ち切り無しの生の最高値で、手じまいより後ろに更に高い足があった時だけ表示",
    style: { display: "inline-flex", alignItems: "center", gap: 2, marginTop: 1, fontSize: "0.92em", whiteSpace: "nowrap" } },
    React.createElement("span", { style: { fontSize: "0.8em", color: "#94A3B8", fontWeight: 700 } }, "実現最高"), inner);
}
function _epOsChainCell(s, alpha, cutLine) {
  var legs, epIdx = -1, judge = null;
  if (_epIsV2(s)) {
    // 2026-07-25b: 既定はOS1〜3（従来）。**実際に手じまい足がOS3より後まで伸びた記録だけ**その足まで表示＝H３/H４行・実現最高と足並みを揃える。
    //   保有していない足は出さない（_elRideVals.exitD＝想定損益と同じ手じまい足）。E未達/×見送り/旧記録は従来どおり3本。
    var _rv = (alpha != null) ? _elRideVals(s, alpha, cutLine) : null;   // cutLine未指定は_elRideVals内で既定15
    var _showN = 3;
    if (_rv) { var _rr0 = _epResolve(s, alpha); if (_rr0 && _rr0.epIdx >= 0) _showN = Math.max(3, _rr0.epIdx + _rv.exitD + 1); }
    legs = _epLegs(s).slice(0, _showN);
    if (alpha != null) { var _rc = _epResolve(s, alpha); if (_rc) { epIdx = _rc.epIdx; judge = _rc.judge; } }
  } else {
    legs = (s && s.osVal != null) ? [{ h: Number(s.osVal), c: s.osConfVal != null ? (s.osConfSign === "-" ? -Number(s.osConfVal) : Number(s.osConfVal)) : null }] : [];
    if (alpha != null && s && s.osVal != null && Number(s.osVal) >= alpha) epIdx = 0;
  }
  if (!legs.length) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  // 期待度シンボル「次○」＝その足の引けの次足期待度（○=次足へ継続/△=中間/×=この足で降りる）2026-07-06f 案A。
  // 配色はフォーム_expBと同一の1本（○赤/△琥珀/×緑）＝旧「H期待は○緑/×赤」の文脈反転を廃止。muted=未記録由来の自動×（グレー）。
  var _expSym = function(sym, muted) {
    if (sym !== "○" && sym !== "△" && sym !== "×") return null;
    var col = muted ? "#9CA3AF" : sym === "△" ? "#B45309" : sym === "○" ? "#C0392B" : "#1E8449";
    return React.createElement("span", { style: { lineHeight: 1.1, fontSize: "0.9em", whiteSpace: "nowrap" } },
      React.createElement("span", { style: { color: "#9CA3AF", fontWeight: 700 } }, "次"),
      React.createElement("span", { style: { fontWeight: 800, color: col } }, sym));
  };
  // 未記録スロットの自動×解決（表示用）2026-07-06g: 旧記録で判断が記録されていない足も、計算上×扱いになるものは「次×」をグレーで明示（ユーザー要望「OS3まで表示」）。
  //  ①記録時EPの保有域外（x>recEp+1＝H2手仕舞い後）②前の足が×/損切り済（×連鎖）。どちらでもない未記録（例: 未達記録の後続待ち足）は従来どおり空。
  var _dispEx = [], _autoEx = [];
  if (_epIsV2(s)) {
    var _a0c = _epOwnAlpha(s), _recEpC = -1;
    if (_a0c != null) { for (var kk = 0; kk < Math.min(3, legs.length); kk++) { if (_epHit(s, legs[kk].h, _a0c)) { _recEpC = kk; break; } } }
    legs.forEach(function(o, i) {
      var ex = _epNextExpAt(s, i), auto = false;
      if (ex == null) {
        var prev = i > 0 ? _dispEx[i - 1] : null;
        if ((_recEpC >= 0 && i > _recEpC + 1) || prev === "×" || prev === "損切り済") { ex = "×"; auto = true; }
      }
      _dispEx.push(ex); _autoEx.push(auto);
    });
  }
  var nodes = [];
  legs.forEach(function(o, i) {
    if (i > 0) nodes.push(React.createElement("span", { key: "ar" + i, style: { color: "#bbb", margin: "0 1px", fontSize: "0.9em" } }, "→"));
    var _val = React.createElement("span", { style: { whiteSpace: "nowrap", display: "inline-flex", alignItems: "center" } },
      o.h != null
        ? React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", fontWeight: 700, color: _vcol(Math.abs(o.h), o.h >= 0) } }, (o.h < 0 ? "↓" : "") + Math.abs(o.h))
        : React.createElement("span", { style: { color: "#ccc" } }, "—"),
      React.createElement("span", { style: { color: "#9CA3AF", fontSize: "0.85em" } }, "("),
      _epSignedNode(o.c, "c" + i),
      React.createElement("span", { style: { color: "#9CA3AF", fontSize: "0.85em" } }, ")"));
    // 数値下のサブ行 2026-07-06f 案A（位置も統一）: 各足の下に「その足の引けの次足期待度」＝フォームのスロット配置と1:1（_epNextExpAt＝新記録のnextExpN対応・シミュでEPが動いても足に固定）。
    // EP足=「↑EP（×宣言後の到達なら（×））」＋その下に次足期待度（=旧H1期待の縦2段）。実エントリーした足（s.entryOsNo=1〜3）には「実E」を併記。
    var _isE = (s && s.entryOsNo != null && (Number(s.entryOsNo) - 1) === i);
    var sub;
    if (i === epIdx) {
      var _epMark = React.createElement("span", { style: { fontWeight: 800, lineHeight: 1.1, whiteSpace: "nowrap" } },
        React.createElement("span", { style: { color: "#0369A1" } }, "↑EP" + (judge === "x" ? "（×）" : "")),
        _isE ? React.createElement("span", { style: { color: "#C0392B" } }, "/実E") : null);
      var _exEp = _epIsV2(s) ? _expSym(_dispEx[i], _autoEx[i]) : null;
      sub = _exEp
        ? React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1.1 } }, _epMark, _exEp)
        : _epMark;
    } else if (_epIsV2(s)) {
      var _expNode = _expSym(_dispEx[i], _autoEx[i]);
      sub = _isE
        ? React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1.1 } }, _expNode, React.createElement("span", { style: { fontWeight: 800, color: "#C0392B", fontSize: "0.85em" } }, "実E"))
        : _expNode;
    } else sub = (_isE ? React.createElement("span", { style: { fontWeight: 800, color: "#C0392B", fontSize: "0.85em" } }, "実E") : null);
    nodes.push(React.createElement("span", { key: "lg" + i, style: { display: "inline-flex", flexDirection: "column", alignItems: "center" } }, _val, sub));
  });
  var _chain = React.createElement("span", { style: { display: "inline-flex", alignItems: "flex-start", whiteSpace: "nowrap" } }, nodes);
  var _mx = _epOsMaxChainNode(s, alpha);
  if (!_mx) return _chain;
  // 2026-07-09: 最高値ノードをOS3の右に横並び（旧=チェーン下に縦積み）＝縦幅を1行分削減。
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "flex-start", gap: 5, whiteSpace: "nowrap" } }, _chain, _mx);
}
// OS4・OS5（4・5本目=hold*/hold2*）が未入力の記録の【未記録】マーク（時間欄の下などに表示）。完備ならnull。
// αシミュでEPが後ろにずれた際に足が足りず深いホールド検証ができない記録を識別する。
function _epIncompleteMark(s) {
  if (!_epIsV2(s)) return null;
  var noOS4 = !(s.holdHighVal != null && s.holdHighVal !== "");
  var noOS5 = !(s.hold2HighVal != null && s.hold2HighVal !== "");
  if (!noOS4 && !noOS5) return null;
  return React.createElement("span", { title: "OS" + [noOS4 ? "4" : null, noOS5 ? "5" : null].filter(Boolean).join("・") + "が未入力（αシミュで足が足りません）",
    style: { display: "inline-block", fontSize: 8, fontWeight: 700, color: "#B45309", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 3, padding: "0 3px", whiteSpace: "nowrap", lineHeight: 1.4, marginTop: 1 } }, "【未記録】");
}
// E欄: ○=E成立 / ×=×宣言後の到達（見送り・参考） / 未達。旧記録は「未達=_elH2Miss・他は○」。
// E欄の「EPとの差」（2026-06-24・ユーザー選択=OS1〜3の最高高値基準）。
// 差 = OS1〜3の最高高値(_elOsMaxAll・アウトカム盲目) − α（ともに水準線比）。
//   〇/×（EP成立）＝＋（ピークがαを何円超えたか）・未達＝−（あと何円でα到達か）。0は±0。色は↑赤/↓緑（水準線比の慣習）。OSデータ無＝null。
function _epEpDiffNode(s, alpha) {
  if (!s || alpha == null) return null;
  var hi = _elOsMaxAll(s);
  if (hi == null) return null;
  var d = hi - alpha;
  var sign = d > 0 ? "+" : d < 0 ? "−" : "±";
  var col = d > 0 ? "#C0392B" : d < 0 ? "#1E8449" : "#888";
  return React.createElement("div", { style: { fontSize: 9, fontWeight: 700, color: col, lineHeight: 1.1, marginTop: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } }, "（" + sign + Math.abs(d) + "）");
}
function _epECell(s, alpha, cutLine) {
  if (!s || alpha == null) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  var _jj = _epEJudge(s, alpha), j = _jj.j, _jn = _jj.node;
  var _diff = (j === "ok" || j === "x" || j === "miss") ? _epEpDiffNode(s, alpha) : null;
  var _ceB = _elCeBadge(s, alpha, cutLine);   // 確定待ちの目印（cutLineを渡した表だけα約定比の差額も出す）
  if (!_diff && !_ceB) return _jn;
  return React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1.05 } }, _jn, _diff, _ceB);
}
// E の印（○・×（同値）・同値・未達・—）と判定。2026-11-20 表のエントリー欄（_elEntryCell）でも使う。
function _epEJudge(s, alpha) {
  var j;
  if (_epIsV2(s)) { var _re = _epResolve(s, alpha); j = _re ? _re.judge : null; }
  else j = s.osVal == null ? null : (_elH2Miss(s, alpha) ? "miss" : "ok");
  var _jn = j === "ok" ? React.createElement("span", { style: { fontWeight: 800, color: "#C0392B", fontSize: 13 } }, "○")
    : (j === "x" && _epIsV2(s) && (function() { var _rl = _elFillEqLoose(function() { return _epResolve(s, alpha); }); return !!(_rl && _rl.judge === "ok"); })())
      ? React.createElement("span", { title: "同値のためエントリーできなかった（高値がちょうどVAP値・α値で、上抜けずに未約定）", style: { fontSize: 10, fontWeight: 800, color: "#0F6E56", whiteSpace: "nowrap" } }, "同値")   // 2026-11-21 ×（同値）→「同値」だけ（ユーザー指示）
    : j === "x" ? React.createElement("span", { style: { fontWeight: 800, color: "#1E8449", fontSize: 13 } }, "×")
    : (j === "miss" && _elEqSelf(s, alpha)) ? React.createElement("span", { title: "指値同値＝OS最大がEPとちょうど同値（上抜けず未約定）", style: { fontSize: 10, fontWeight: 800, color: "#0F6E56", whiteSpace: "nowrap" } }, "同値")
    : j === "miss" ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#7C3AED", whiteSpace: "nowrap" } }, "未達")
    : React.createElement("span", { style: { color: "#ccc" } }, "—");
  return { j: j, node: _jn };
}
// EP損益欄: 旧「OS値・確定値・α値比値幅・結果/EP損益」を1セルに統合。「高値→確定値/α比/結果・損益」。
// pnlDisp=損益表示ノード(各表のランク付き表示を注入・nullなら内蔵表示)。
function _epPnlCell(s, alpha, cutLine, pnlDisp) {
  if (!s || alpha == null) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  var res = _elDynResult(s, alpha, cutLine);
  var j = _epIsV2(s) ? (function() { var r = _epResolve(s, alpha); return r ? r.judge : null; })() : (s.osVal != null && _elH2Miss(s, alpha) ? "miss" : "ok");
  if (j === "x") {
    // ×見送り: 取引していた場合のEP損益を「×見送り（…）」で参考表示（本合計・（）参考とも算入無し＝表示と×見送り分析専用）。
    // H損益の×（_elHoldStackInner level2）と同じくらい薄く＝全体 opacity 0.6（中身の取引していたら値も淡くする）。
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", color: "#9CA3AF", opacity: 0.6 } },
      React.createElement("span", { key: "xm", style: { fontSize: 12, color: "#1E8449", fontWeight: 800, marginRight: 2 } }, "×"),
      React.createElement("span", { key: "op", style: { color: "#9CA3AF" } }, "（"),
      (function() { var _t = _epAsTraded(s, alpha), _rt = _epResolve(_t, alpha); return (_rt && _rt.judge === "x") ? React.createElement("span", { key: "nt" }, "—") : _epPnlCell(_t, alpha, cutLine, null); })(),   // 2026-12-02 取引していたらの記録がまだ×なら呼び直さない（無限に呼び直して画面が落ちた）
      React.createElement("span", { key: "cp", style: { color: "#9CA3AF" } }, "）"));
  }
  if (j === "miss" || res === "miss") {
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 2, whiteSpace: "nowrap" } }, _qMissCell());
  }
  var eph = null, epc = null;
  if (_epIsV2(s)) { var _r2 = _epResolve(s, alpha); if (_r2 && _r2.ep) { eph = _r2.ep.h; epc = _r2.ep.c; } }
  else {
    eph = s.osVal != null ? Number(s.osVal) : null;
    epc = s.osConfVal != null ? (s.osConfSign === "-" ? -Number(s.osConfVal) : Number(s.osConfVal)) : null;
  }
  var pnl = _elDynPlanned(s, alpha, cutLine);
  var _resEl = res === "ok" ? React.createElement("span", { style: { color: "#C0392B", fontWeight: 700 } }, "○")
    : res === "ng" ? React.createElement("span", { style: { color: "#1E8449", fontWeight: 700 } }, "×")
    : res === "draw" ? React.createElement("span", { style: { color: "#6B7280", fontWeight: 700 } }, "△")
    : React.createElement("span", { style: { color: "#ccc" } }, "—");
  var nodes = [];
  nodes.push(React.createElement("span", { key: "h", style: { fontVariantNumeric: "tabular-nums", fontWeight: 700, color: eph != null ? _vcol(Math.abs(eph), eph >= 0) : "#ccc" } }, eph != null ? ((eph < 0 ? "↓" : "↑") + Math.abs(eph)) : "—"));
  nodes.push(React.createElement("span", { key: "a1", style: { color: "#bbb", margin: "0 1px" } }, "→"));
  nodes.push(_epSignedNode(epc, "c"));
  if (epc != null) {
    var _ew = alpha - epc, _ewAbs = Math.abs(_ew);
    nodes.push(React.createElement("span", { key: "sl1", style: { color: "#ddd", margin: "0 2px" } }, "/"));
    nodes.push(_ew === 0
      ? React.createElement("span", { key: "ew", style: { color: "#888" } }, _elAW() + "0")
      : React.createElement("span", { key: "ew", style: { fontVariantNumeric: "tabular-nums", color: _vcol(_ewAbs, _ew < 0), fontWeight: 700 } }, _elAW() + (_ew > 0 ? "↓" : "↑") + _ewAbs));
  }
  nodes.push(React.createElement("span", { key: "sl2", style: { color: "#ddd", margin: "0 2px" } }, "/"));
  nodes.push(React.createElement("span", { key: "rs" }, _resEl));
  nodes.push(React.createElement("span", { key: "pn", style: { marginLeft: 2, display: "inline-flex", alignItems: "center" } },
    pnlDisp != null ? pnlDisp
      : (pnl != null
        ? React.createElement("span", { style: { display: "inline-flex", alignItems: "center" } },
            _elHoldGradeBadge(_profitGradeFromPnl(pnl, 1)),
            React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(pnl) } }, _elPnlFmt(pnl)))
        : React.createElement("span", { style: { color: "#ccc" } }, "—"))));
  var _epInner = React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } }, nodes);
  if (_epIsTriEntry(s, alpha)) {
    // EP-OS△（△の確信度でエントリー）→ （）でくくる（参考＝合計の（）内・（）外は0）。文字の薄さは○と同じ（薄くしない）。
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" } },
      React.createElement("span", { key: "ts", style: { color: "#B45309", fontWeight: 800, marginRight: 1 } }, "△"),
      React.createElement("span", { key: "td", style: { color: "#6B3A0F", fontWeight: 900 } }, "（"),
      _epInner,
      React.createElement("span", { key: "tc", style: { color: "#6B3A0F", fontWeight: 900 } }, "）"));
  }
  return _epInner;
}
// 【_elIsValidReach（有効な到達）は2026-07-29cに廃止】期間表の「到達」＝EPに乗った件数＝E成立母数（_elDynResultが決着）へ統一したため、
//  「③到達足の次足期待度が×／損切り済／未設定を除く」判定は不要になった（ユーザー決定「EPに乗った分でいい」）。母数は各表がすでに持つE成立件数を使う。
// 成立率の到達判定: v2=3本以内にα値到達、旧記録=OS値≥α。
function _epReachedAt(s, alpha) {
  if (s == null || alpha == null) return false;
  if (_epIsV2(s)) { var _rr = _epResolve(s, alpha); return !!(_rr && _rr.epIdx >= 0); }
  return s.osVal != null && Number(s.osVal) >= alpha;
}
// === 表共通の表示・集計ヘルパー（各表に重複していたローカル実装を統合 2026-06-12）===
// ランクバッジ18px（旧: _esBadge/_trBadge/_pbBadge）
function _elGradeBadge18(grade) {
  if (!grade) return null;
  var gs = _GRADE_STYLE[grade] || _GRADE_STYLE.Z;
  return React.createElement("span", { title: grade,
    style: { display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 18, height: 18, borderRadius: "50%",
      background: gs.bg, color: gs.color, border: "1.5px solid " + gs.border,
      fontWeight: 800, fontSize: 10, marginRight: 3, flexShrink: 0 } }, grade);
}
// 固定幅レーン（旧: _esLane/_trLane/_lane）
function _elLane(child, w, align) { return React.createElement("span", { style: { display: "inline-flex", width: w, minWidth: w, justifyContent: align || "center", alignItems: "center", flexShrink: 0 } }, child); }
function _elPnlColor(v) { return v == null ? "#ccc" : v > 0 ? "#C0392B" : v < 0 ? "#1E8449" : "#888"; }
function _elPnlFmt(v) { return v == null ? "—" : (v > 0 ? "+" : "") + v.toLocaleString() + "円"; }
// 実現損益の「実額」と「1000株換算」を出す単一源 2026-08-04。
// 実額＝取引に紐づいていれば item.pnl、無ければ保存値 signal.realizedPnl(+符号)。1000株換算＝実額÷株数×1000。
// 株数(signal.shares)未入力の記録は換算しようがないので per100 は null＝表の下段を出さない（換算済みのフリをしないため）。
// ⚠️ バッジの_profitGradeFromPnlRealは実額スケール（通常グレードの10倍・S=25001円〜）なので、必ず real の方に付ける。
function _elPer100Of(v, s) {
  var sh = (s && Number(s.shares) > 0) ? Number(s.shares) : 0;
  return (v == null || sh <= 0) ? null : Math.round(v / sh * _SN_KSH);   // 2026-11-20s 1000株換算
}
// signal.itemId から取引アイテムを引く 2026-08-17j。_elCollectAllSignals が内部でやっている同じ引き当てを、
// recラッパーを持たない呼び出し（チャートのグレード計算など）から使えるように単独関数化した。
function _elItemOfSig(data, date, s) {
  if (!data || !s || s.itemId == null || !date) return null;
  var dd = (data.trades || {})[date];
  if (!dd || !Array.isArray(dd.items)) return null;
  for (var i = 0; i < dd.items.length; i++) { if (String(dd.items[i].id) === String(s.itemId)) return dd.items[i]; }
  return null;
}
function _elRealPnlPair(s, item) {
  var v = (item && item.pnl != null) ? Number(item.pnl) : _elSignedVal(s && s.realizedPnl, s && s.realizedPnlSign);
  if (v == null) return { real: null, per100: null, shares: 0 };
  var sh = (s && Number(s.shares) > 0) ? Number(s.shares) : 0;
  return { real: Math.round(v), per100: _elPer100Of(v, s), shares: sh };
}
// ランク+金額のレーン表示（旧: _esRPnlDisp/_trRPnlDisp/_rPnlDisp。valW=金額レーン幅・showZ=Zも表示）
// 2026-08-04 sub=下段に小さく併記する1000株換算額。null/未指定なら従来どおり1段＝実現損益以外の欄は不変。
function _elRPnlDispW(v, grade, valW, showZ, sub) {
  var badge = (grade && (grade !== "Z" || showZ)) ? _elGradeBadge18(grade) : null;
  if (v == null && badge == null) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  var val = v == null ? React.createElement("span", { style: { color: "#ccc" } }, "—")
    : React.createElement("span", { style: { fontWeight: 600, color: _elPnlColor(v) } }, _elPnlFmt(v));
  var main = React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } },
    _elLane(badge, 22), _elLane(val, valW || 72, "flex-start"));
  if (sub == null || v == null) return main;
  // 2026-08-05 下段（1000株換算）を主表示と同じ文字サイズ・同じ色に。バッジも付ける。
  // ⚠️ 1000株換算は【通常スケール】(_profitGradeFromPnl・S=2501円〜)で判定する。上段の実額は実額スケール(10倍)なので、
  //    同じ金額でもランクは別物になる＝それぞれの土俵の凡例と一致する。単位の「100株」だけ小さい灰色で添える。
  return React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "stretch", whiteSpace: "nowrap" } },
    main,
    React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 3, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", marginTop: 1 } },
      _elLane(_elGradeBadge18(_profitGradeFromPnl(sub, 1)), 22),
      React.createElement("span", { style: { fontSize: 9, color: "#94A3B8" } }, "1000株"),
      React.createElement("span", { style: { fontWeight: 600, color: _elPnlColor(sub) } }, _elPnlFmt(sub))));
}
// 合計表示: 全体値のみ（無ければAB値）にランクを付けて表示（旧: _esRPnlDispABAll/_trRPnlDispABAll/_rPnlDispABAllPb/_rPnlDispABAllSv）
function _elRPnlDispABAll(abV, allV, abGrade, allGrade) {
  var _v = allV != null ? allV : abV;
  var _g = allGrade || abGrade;
  if (_v == null) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } },
    _g ? _elGradeBadge18(_g) : null,
    React.createElement("span", { style: { fontWeight: 600, color: _elPnlColor(_v) } }, _elPnlFmt(_v)));
}
// 損益変化(○yes/△mid/ーnone/×no)の自動導出（旧: _dynHoldProfitES/_dynHPtr等）。hp=H損益・pp=EP損益・res=EP結果。
function _elDeriveHoldProfit(hp, pp, res, fallback) {
  if (hp == null) return fallback;
  if (res === "miss" || res === "draw") return hp > 0 ? "yes" : hp < 0 ? "no" : "none";
  if (pp == null) return fallback;
  if (pp > 0 && hp > 0) return hp > pp ? "yes" : hp < pp ? "mid" : "none";
  if (pp < 0 && hp < 0) return "no";
  if (pp > 0 && hp < 0) return "no";
  if (pp < 0 && hp > 0) return "yes";
  if (hp === 0) return "none";
  return fallback;
}
// ===== #2 時間かぶりの合計除外 2026-07-07 [[project_scalping_total_pnl_system #2]] =====
// かぶり＝同一日・全銘柄のv2算入記録を時刻昇順に並べ、遅い方のシグナル時刻が早い方の手じまい足の時刻以内（＝早い方の保有[EP〜手じまい]に遅い方のシグナルが入った）なら「上限2個の貪欲ペアリング」でペア化 2026-07-16（旧＝隣接5分以内）
// （例 9:31/9:34/9:39/9:42/9:47 → {9:31,9:34}{9:39,9:42}{9:47}）。残す方の選定 2026-07-08 ユーザー指示:
// 「時刻が異なれば早い方(=ペアの先頭)を残す（損益に依らず＝リアルタイムで先に入った方）／同時刻(分が同じ)のときだけ（）外想定損益
// (_elHoldFinalPartsのmain・採用α/採用損切り)が小さい方を残す（同額は先を残す）」＝残さない方（遅い方／同時刻なら損益大）を合計額から除外。どちらかmain無しのペアは除外なし・単独記録は除外なし。
// 母数＝v2(_epIsV2)かつ算入(_elInclTotal)・時刻無しは対象外。返り値 {excluded:{key:1}, marked:{key:1}}＝除外keyと「※被り有」（残した側）key。
// data.charts参照でmemo化（保存でchartsの識別が変わると再計算）。配線は「表示総計」のみ＝α総当たり/理想α系(_elIdealAlphaV2/_elBaseAlphaEval等)には付けない。
// scopeStock を渡すと「その銘柄の記録だけ」でペアリング＝同一銘柄内の被りだけ除外（銘柄別のみのビュー用 2026-07-08）。
// 省略/null＝全銘柄横断（従来どおり＝本日/今週/検索日カード/ホーム月次/カレンダー等の全銘柄合算ビュー）。scopeごとにmemo。
var _elCollMemo = {};
var _EL_COLL_EMPTY_PICK = {};
function _elCollKey(stock, date, s) { return stock + "|" + date + "|" + ((s && s.id != null && s.id !== "") ? String(s.id) : (((s && s.time) || "") + "|" + ((s && (s.tag || "")) || ""))); }
// 選抜の保存先＝data.collPick { <グループID>: <選抜されたkey> } 2026-08-19b。
// ⚠️**1グループ1エントリ**にしてあるのは同期のため。旧案の { key:1 } フラット集合だと選び直しが「delete＋add」になるが、
//   _mergeRemoteMeta(app-01)は入れ子オブジェクトに _v が無いと rv===undefined を out[key]=lv に落とす＝**削除が伝播しない**。
//   結果、端末Aの旧選抜と端末Bの新選抜が和集合になり、「先にソートされる方」が勝って**選び直しが黙って元に戻る**。
//   gidキーなら選び直しは同じキーの**上書き**（primitiveは _mergeRemoteMeta が return remote で伝播する）＝削除が要らない。
// gidは (scope, 日付, 先頭メンバーkey) から作る。メンバーが増減してgidがずれた場合に備え、解決時は
// 「collPickの**値**として現れているメンバー」も拾う（_pickValsの逆引き）＝取りこぼしても選抜が消えない。
function _elCollGid(scopeStock, date, firstKey) { return (scopeStock || "") + "\u0001" + date + "#" + firstKey; }
function _elCollPickMap(data) { return (data && data.collPick) || _EL_COLL_EMPTY_PICK; }
// 自動確定の境界日。この日より**前**の日付のグループは、手動選抜が無ければ旧ルールで自動確定して扱う（移行案あ）。
// これを日付で持つことで、Firebaseから後から古い履歴が届いても正しく自動確定される（一括書き込みの移行処理が不要になる）。
function _elCollPickSince(data) { return (data && data.collPickSince) || null; }
// ===== 時間かぶり＝「同じ枠を奪い合う記録のグループ」＋どれを算入するかの手動選抜 2026-08-19 全面改訂（ユーザー決定）=====
// 旧実装からの変更点は2つ。
//  ①旧は arr を **2件ずつ(i += 2)** に区切ってペアにしていた。そのため同時刻に4件並ぶと {1,2}{3,4} の2組に割れ、
//    組ごとに1件残す＝**必ず2件が生き残る**（合計に2件算入されるバグ）。さらに片方が main無し（未達）だとその組は
//    「除外なし」で素通りするのに i だけ2つ進むので、**残りの記録と一度も比較されない記録**が出ていた。
//    実測（2026-08-19 10:55 の4件）で JX金属+古河電工=+300円 が算入され、フジクラだけが除外されていた。
//    → **重なりの連鎖をまとめて1グループ＝1枠**に変更。グループからは必ず1件だけが算入される。
//  ②旧は残す方をアプリが自動決定していた。→ **手動選抜(data.collPick)が正本**。自動選抜はしない。
//    未選択のグループは「選抜待ち」＝**グループ全員を合計から外す**（excludedに入れる）。
//    こうすると合計が過大にも過少にもならず、「まだ確定していない」ことだけが伝わる。
//    既存データは data.collPickSince（境界日）より前を旧ルールでその場確定するので、過去の日が未確定にはならない（移行案あ）。
// 母数＝v2(_epIsV2)かつ算入(_elInclTotal)・時刻無しは対象外。
// **未達(main無し)も選抜対象に含む**（選べば0円＝「この枠は実質ノートレード」の意思表示）2026-08-19 ユーザー決定。
// 返り値 {excluded, marked, pending, na, info, groups, groupOf}:
//   excluded＝合計に入れない全key（未選択グループの全員＋選抜済グループの非選抜側）。marked＝選抜された側（※被り有）。
//   pending＝未選択グループの全員。na＝未達(main無し)。groups[gid]={date,members,list,picked}。groupOf[key]=gid。
// scopeStock を渡すと「その銘柄の記録だけ」でグループ化＝同一銘柄内の被りだけ（銘柄別ビュー用 2026-07-08）。
// 省略/null＝全銘柄横断（本日/今週/検索日カード/ホーム月次/カレンダー等の全銘柄合算ビュー）。scopeごとにmemo。
// 1記録の「枠」＝{key, stock, time, min(シグナル時刻の分), exitMin(手じまい時刻の分), hasEp, main}。母数外・時刻なしは null。
//   noIncl=true は算入の判定を飛ばす（記録フォームのプレビュー用＝呼び出し側で算入を判定済み）2026-11-26。
var _elCollToMin = function(t) { if (!t) return null; var m = String(t).match(/(\d{1,2})\s*[:：]\s*(\d{1,2})/); return m ? (Number(m[1]) * 60 + Number(m[2])) : null; };
function _elCollEntry(data, stock, date, sig, cut, scopeStock, noIncl) {
  var s = _compatSignal(sig);
  if (!_epIsV2(s)) return null;
  if (!noIncl && !(scopeStock ? _elInclTotal(s) : _elInclTotalAmt(data, { stock: stock, date: date, signal: s }))) return null;
  var mn = _elCollToMin(s.time);
  if (mn == null) return null;
  var _own = _epOwnAlpha(s);
  var _rv = _elRideVals(s, _own, cut);   // 手じまい足（EP起算の本数）2026-07-16
  var _exMin = (_rv && _rv.exitIdx != null) ? (mn + _rv.exitIdx) : mn;   // 手じまい足の時刻＝シグナル時刻＋手じまい足index。未達(_rv=null)は建玉が無いので自分の時刻のまま＝枠を伸ばさない
  return { key: _elCollKey(stock, date, s), stock: stock, time: s.time || "", min: mn, exitMin: _exMin, hasEp: !!_rv, main: _elHoldFinalParts(s, _own, cut).main };
}
// 時刻順の配列を「重なりの連鎖」ごとのグループに分ける（次の記録のシグナル時刻が、ここまでの手じまい時刻の最大値以内なら同じ枠）。
function _elCollChains(arr) {
  var out = [], i = 0;
  while (i < arr.length) {
    var list = [arr[i]], end = arr[i].exitMin, j = i + 1;
    while (j < arr.length && arr[j].min <= end) { list.push(arr[j]); if (arr[j].exitMin > end) end = arr[j].exitMin; j++; }
    i = j; out.push(list);
  }
  return out;
}
var _elCollSort = function(a, b) { return (a.min - b.min) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); };
// 2026-11-26 銘柄の優先順（SBG→フジクラ）での自動算入は廃止（ユーザー指示）＝未選択のグループは早い時刻の記録を仮に算入（_elCollAutoPickKey）。
//   true の間だけ旧の優先順で選ぶ（一回性の移行 _migCollPri1126 が今の結果を手動選抜として書き込むためだけに使う）。
var _EL_COLL_USE_PRI = false;
function _elCollisionExcludedSet(data, scopeStock) {
  var charts = (data && data.charts) || {};
  // ②データのみ除外（2026-07-22e）: 全銘柄横断(scope=null)の被り母数は_elInclTotalAmtで絞る＝データのみ（候補で未指定の参考トレード）は実トレード枠を占有しない。銘柄別scopeは_elInclTotalのまま。
  var _dsRef = (data && data.dailyStock) || null;
  var _poolRef = (data && data.custom && data.custom.rotatingStocks) || null;
  var _pickRef = _elCollPickMap(data);   // 選抜が変われば再計算（memoキーに含める）
  var _since = _elCollPickSince(data);
  var _mk = scopeStock || "";
  var _m = _elCollMemo[_mk];
  if (_m && _m.charts === charts && _m.ds === _dsRef && _m.pool === _poolRef && _m.pick === _pickRef && _m.since === _since && _m.loose === _EP_EQ_LOOSE) return _m.set;
  var _pickVals = {};   // gidずれ対策の逆引き: 選抜されたkeyの集合
  for (var _pk in _pickRef) { if (_pickRef.hasOwnProperty(_pk)) _pickVals[_pickRef[_pk]] = 1; }
  var byDay = {};
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c || !Array.isArray(c.signals)) return;
    var idx = ck.lastIndexOf("_");
    if (idx < 0) return;
    var stock = ck.slice(0, idx), date = ck.slice(idx + 1);
    if (scopeStock && stock !== scopeStock) return;   // 銘柄別ビュー: 自銘柄以外は被り母数に入れない 2026-07-08
    var cut = (c.cutLine != null) ? Number(c.cutLine) : 15;
    c.signals.forEach(function(sig) {
      var e = _elCollEntry(data, stock, date, sig, cut, scopeStock);
      if (e) (byDay[date] = byDay[date] || []).push(e);
    });
  });
  var excluded = {}, marked = {}, info = {}, pending = {}, na = {}, groups = {}, groupOf = {};
  Object.keys(byDay).forEach(function(d) {
    var arr = byDay[d].sort(_elCollSort);
    _elCollChains(arr).forEach(function(list) {
      // 重なりの連鎖を1グループに畳む: 次の記録のシグナル時刻が、ここまでのグループの手じまい時刻の最大値以内なら同じ枠を奪い合っている。
      // main無しは2種類あるので区別する。"miss"＝EP未到達＝真の未達（選べば枠は0円）。
      // "ref"＝EPには到達したが（）外の想定損益が無い（_elHold2TotPartsFixedが{main:null,ref:X}を返すケース）。
      // 後者を「未達・0円」と説明すると嘘になる（（）内参考値は従来どおり集計される）ので表示を分ける。
      for (var q = 0; q < list.length; q++) { if (list[q].main == null) na[list[q].key] = list[q].hasEp ? "ref" : "miss"; }
      if (list.length < 2) return;   // 単独＝奪い合いが無いので選抜も除外も不要（従来どおり）
      var gid = _elCollGid(scopeStock, d, list[0].key);
      var picked = null;
      var _pv = _pickRef[gid];
      for (var p = 0; p < list.length; p++) { if (list[p].key === _pv) { picked = list[p]; break; } }
      if (!picked) { for (var p2 = 0; p2 < list.length; p2++) { if (_pickVals[list[p2].key]) { picked = list[p2]; break; } } }   // gidずれの取りこぼしを拾う
      // 手動選抜が無いとき自動確定するのは次の2つ。どちらでもなければ「選抜待ち」＝合計から外す。
      //  ①銘柄別scope: 選抜UI（ラジオ）は全銘柄横断のグループにしか出ないので、銘柄別スコープ固有のグループは
      //    そのままだと**どこからも選べない**まま永久に合計から消える。手動選抜は横断側の1本に任せ、こちらは常に自動確定する。
      //  ②境界日より前の日付: 移行案あ＝過去の記録が一斉に選抜待ちにならないようにする。
      var _auto = !picked && (scopeStock || (_since && d < _since));
      if (_auto) { var _ak = _elCollAutoPickKey(list); for (var p3 = 0; p3 < list.length; p3++) { if (list[p3].key === _ak) { picked = list[p3]; break; } } }
      // 手動選抜が無ければ銘柄の優先順位で自動的に算入 2026-10-07（ユーザー指示「被り除外はSBG→フジクラ→その他の銘柄の順に優先的に自動で算入」）。
      //   以前は未選択のグループが「選抜待ち」＝全員が合計から外れていた。手動選抜(data.collPick)は従来どおり最優先＝ラジオ〇で選び直せばそちらが勝つ。
      var _autoPri = false;
      if (!picked) { var _pk0 = _EL_COLL_USE_PRI ? _elCollPriorityPickKey(list) : _elCollAutoPickKey(list); for (var p4 = 0; p4 < list.length; p4++) { if (list[p4].key === _pk0) { picked = list[p4]; _autoPri = true; break; } } }
      var members = list.map(function(m) { return m.key; });
      members.forEach(function(k) { groupOf[k] = gid; });
      groups[gid] = { gid: gid, date: d, members: members, list: list, picked: picked ? picked.key : null, auto: !!_auto, autoPri: _autoPri };
      if (!picked) {
        // 層1: 選抜待ちのグループは全員を合計から外す。件数/到達/勝率は従来どおり残る（被り除外と同じ規約）。
        list.forEach(function(m) { pending[m.key] = 1; excluded[m.key] = 1; info[m.key] = { role: "pending", own: m.main, n: list.length }; });
      } else {
        marked[picked.key] = 1;
        var other = null;
        list.forEach(function(m) {
          if (m.key === picked.key) return;
          excluded[m.key] = 1;
          if (!other) other = m;
          info[m.key] = { role: "drop", own: m.main, oStock: picked.stock, oTime: picked.time, oMain: picked.main, n: list.length - 1 };
        });
        info[picked.key] = { role: "keep", own: picked.main, oStock: other ? other.stock : "", oTime: other ? other.time : "", oMain: other ? other.main : null, n: list.length - 1 };
      }
    });
  });
  var _set = { excluded: excluded, marked: marked, pending: pending, na: na, info: info, groups: groups, groupOf: groupOf, byDay: byDay };
  _elCollMemo[_mk] = { charts: charts, ds: _dsRef, pool: _poolRef, pick: _pickRef, since: _since, loose: _EP_EQ_LOOSE, set: _set };
  return _set;
}
// r={stock,date,signal} が合計から外れているか／選抜された側（※被り有）か。
// 第3引数 scope（銘柄名）を渡すと同一銘柄内のみのグループを参照＝銘柄別ビュー用。省略時は全銘柄横断 2026-07-08。
function _elCollExcluded(data, r, scope) { return !!(r && r.signal && _elCollExclAt(data, r.stock, r.date, r.signal, scope)); }
// 2026-12-07 銘柄別（scope あり）でも、全銘柄で見た被りの組があればその結果（被り選外は合計に入れない・早見表 _elCollExclMixed と同じ）・無ければ銘柄の中の被り（ユーザー指示「被り選外も合計に入るの？」）
function _elCollExclAt(data, stock, date, s, scope) {
  var k = _elCollKey(stock, date, s);
  if (scope) { var g = _elCollisionExcludedSet(data, null); if (g.groupOf && g.groupOf[k]) return !!g.excluded[k]; }
  return !!_elCollisionExcludedSet(data, scope).excluded[k];
}
function _elCollMarked(data, r, scope) { return !!(r && r.signal && _elCollisionExcludedSet(data, scope).marked[_elCollKey(r.stock, r.date, r.signal)]); }
// 選抜待ち（＝未選択グループの一員）。excludedにも入っているので合計からは既に外れている 2026-08-19。
function _elCollPending(data, r, scope) { return !!(r && r.signal && _elCollisionExcludedSet(data, scope).pending[_elCollKey(r.stock, r.date, r.signal)]); }
// （）外の想定損益を持たない記録。選抜対象には含む 2026-08-19。
function _elCollNa(data, r, scope) { return !!(r && r.signal && _elCollisionExcludedSet(data, scope).na[_elCollKey(r.stock, r.date, r.signal)]); }
// その種別。"miss"＝EP未到達＝未達／"ref"＝EP到達済みだが（）外損益なし／null＝該当なし 2026-08-19b。
function _elCollNaKind(data, r, scope) { return (r && r.signal && _elCollisionExcludedSet(data, scope).na[_elCollKey(r.stock, r.date, r.signal)]) || null; }
// この記録が属する選抜グループ（単独記録＝奪い合い無しならnull）。
function _elCollGroupOf(data, r, scope) {
  if (!r || !r.signal) return null;
  var st = _elCollisionExcludedSet(data, scope), g = st.groupOf[_elCollKey(r.stock, r.date, r.signal)];
  return g ? st.groups[g] : null;
}
// signal直渡し版（recラッパーが無いループ用: カレンダー月次/日別ランク・検索日カード・早見表等）。scope省略=全銘柄横断。
function _elCollExcludedSig(data, stock, date, s, scope) { return !!(s && _elCollExclAt(data, stock, date, s, scope)); }
// recs配列中の「合計から落ちた」件数（KPI等の可視化用）。選抜待ちも**数に含める** 2026-08-19b。
// ⚠️一度は選抜待ちを除いて数えていたが、警告バーを持たないビュー（記録帳KPI・銘柄タブ等）で
//   「被り除外0件」と出るのに金額だけ消える＝無言の欠損になるため差し戻した。組数は_elCollPendingGroupCountで別に出す。
function _elCollExclCountRecs(data, recs, scope) { var n = 0; (recs || []).forEach(function(r) { if (_elCollExcluded(data, r, scope)) n++; }); return n; }
// recs配列に含まれる「選抜待ち」の**組数**（件数ではない）。警告バー/合計欄の注記用 2026-08-19。
function _elCollPendingGroupCount(data, recs, scope) {
  var st = _elCollisionExcludedSet(data, scope), seen = {}, n = 0;
  (recs || []).forEach(function(r) {
    if (!r || !r.signal) return;
    var k = _elCollKey(r.stock, r.date, r.signal);
    if (!st.pending[k]) return;
    var g = st.groupOf[k];
    if (g && !seen[g]) { seen[g] = 1; n++; }
  });
  return n;
}
// 選抜を保存。同じグループの他メンバーの選抜は消す＝1グループ必ず1件 2026-08-19。
function _elCollSetPick(save, data, r, scope) {
  if (!save || !r || !r.signal) return;
  var key = _elCollKey(r.stock, r.date, r.signal);
  var g = _elCollGroupOf(data, r, scope);
  if (!g) return;
  save(function(prev) {
    var pick = Object.assign({}, (prev && prev.collPick) || {});
    // gidがずれて残った古いエントリ（値がこのグループのメンバー）を掃除してから、gidキーを上書きする。
    // 通常の選び直しは delete を伴わない**上書き**になるので、_mergeRemoteMeta の削除非伝播に引っかからない。
    var mem = {};
    g.members.forEach(function(k) { mem[k] = 1; });
    Object.keys(pick).forEach(function(gk) { if (mem[pick[gk]]) delete pick[gk]; });
    pick[g.gid] = key;
    return Object.assign({}, prev, { collPick: pick });
  });
}
// ===== 記録フォームの時間被りプレビュー 2026-11-26（ユーザー要望「時間被りとわかったら、記録を追加するときに示し、どれを優先するか選べるように」）=====
// mySig＝フォームの今の中身（保存前）。oldKey＝編集前の自分のkey（同じ記録を二重に数えない）。全銘柄横断（scope=null）で、自分を入れたときの連鎖グループを返す。
// 返り値 null（被りなし）か { list:[枠…（自分は isMe:true）], cur: 今の手動選抜のkey（自分なら "__me__"）・無ければ null, auto: 未選択のとき仮に算入されるkey }。
function _elCollPreview(data, stock, date, mySig, cut, oldKey) {
  var st = _elCollisionExcludedSet(data, null);
  var me = _elCollEntry(data, stock, date, mySig, cut, null, true);
  if (!me) return null;
  me = Object.assign({}, me, { isMe: true });
  var arr = (st.byDay[date] || []).filter(function(e) { return e.key !== oldKey && e.key !== me.key; }).concat([me]).sort(_elCollSort);
  var grp = null;
  _elCollChains(arr).forEach(function(l) { if (l.indexOf(me) >= 0) grp = l; });
  if (!grp || grp.length < 2) return null;
  var pm = _elCollPickMap(data), cur = null;
  if (oldKey && st.groupOf[oldKey]) { var g0 = st.groups[st.groupOf[oldKey]]; if (g0 && pm[g0.gid] === oldKey) cur = "__me__"; }
  if (!cur) grp.forEach(function(e) { if (cur || e.isMe) return; var g = st.groupOf[e.key], gr = g && st.groups[g]; if (gr && pm[gr.gid] && pm[gr.gid] === e.key) cur = e.key; });
  var ak = _elCollAutoPickKey(grp), auto = null;
  grp.forEach(function(e) { if (e.key === ak) auto = e.isMe ? "__me__" : e.key; });
  return { list: grp, cur: cur, auto: auto };
}
// 保存の直後に選抜を書き込む（save の更新関数の中で使う）。prev＝記録を保存した後のデータ。pickKey＝選んだ記録のkey。
//   保存後のグループに pickKey が居なければ何もしない（被りが無くなった・合計に入らない記録になった等）。
function _elCollApplyPick(prev, pickKey) {
  if (!prev || !pickKey) return prev;
  var st = _elCollisionExcludedSet(prev, null), gid = st.groupOf[pickKey], g = gid && st.groups[gid];
  if (!g) return prev;
  var pick = Object.assign({}, prev.collPick || {}), mem = {};
  g.members.forEach(function(k) { mem[k] = 1; });
  Object.keys(pick).forEach(function(gk) { if (mem[pick[gk]]) delete pick[gk]; });
  pick[g.gid] = pickKey;
  return Object.assign({}, prev, { collPick: pick });
}
// フォームの欄（⏱ 時間被り）。pv＝_elCollPreview の返り値・sel＝選んだkey（"__me__"＝この記録）・onPick(key)。
function _ElCollFormBox(_p) {
  var pv = _p.pv; if (!pv) return null;
  var eff = _p.sel || pv.cur || pv.auto;
  var _row = function(e) {
    var k = e.isMe ? "__me__" : e.key, on = k === eff;
    return React.createElement("div", { key: k, role: "radio", "aria-checked": on ? "true" : "false", tabIndex: 0,
      onClick: function() { _p.onPick(k); }, onKeyDown: function(ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); _p.onPick(k); } },
      style: { display: "flex", alignItems: "center", gap: 8, padding: "5px 8px", borderRadius: 6, cursor: "pointer", marginTop: 3,
        background: on ? "#FFF7ED" : "#fff", border: "1px solid " + (on ? "#FB923C" : "#E7E5E4") } },
      React.createElement("span", { style: { width: 14, height: 14, borderRadius: "50%", border: "2px solid " + (on ? "#DC2626" : "#C9BCA4"), display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxSizing: "border-box" } },
        on ? React.createElement("span", { style: { width: 6, height: 6, borderRadius: "50%", background: "#DC2626" } }) : null),
      React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#334155", minWidth: 40 } }, e.time || "—"),
      React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#334155", flex: 1, minWidth: 0 } }, e.isMe ? "この記録（" + e.stock + "）" : e.stock),
      React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: _elPnlColor(e.main) } }, e.hasEp ? _elPnlFmt(e.main) : "未達"));
  };
  var note = _p.sel ? "保存すると、選んだ記録を合計に入れます（ほかは合計から外れ、件数は残ります）。"
    : pv.cur ? "前に選んだ記録が合計に入っています。選び直すと保存で反映します。"
    : "まだ選ばれていません。選ばないまま保存すると、早い時刻の記録が仮に合計に入ります（あとから表の〇でも選べます）。";
  return React.createElement("div", { style: { margin: "4px 0 10px", padding: "8px 10px", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 8 } },
    React.createElement("div", { style: { fontSize: 12, fontWeight: 800, color: "#B45309" } }, "⏱ 時間被りあり（" + pv.list.length + "件）― どれを合計に入れますか？"),
    pv.list.map(_row),
    React.createElement("div", { style: { fontSize: 10, color: "#92400E", marginTop: 4, lineHeight: 1.5 } }, note));
}
// 被り除外の既定の優先順位（手動選抜が無いグループで自動的に算入する銘柄の順）2026-10-07。上ほど優先・載っていない銘柄は最後（その中では早い時刻）。
var _EL_COLL_PRIORITY = ["SBG", "フジクラ"];
function _elCollPriorityRank(stock) { var i = _EL_COLL_PRIORITY.indexOf(stock); return i < 0 ? _EL_COLL_PRIORITY.length : i; }
// 優先順位で1件を選ぶ。まず「想定損益を持つ記録（実際に建玉を持った記録）」に絞る＝優先銘柄が未達（建玉なし）のときに、
//   その枠が0円で確定して他銘柄の実損益が消えるのを避ける（_elCollAutoPickKey と同じ考え方）。全員が想定損益なしなら全員から選ぶ。
//   同順位は早い時刻（listはmin昇順）。
function _elCollPriorityPickKey(list) {
  if (!list || !list.length) return null;
  var pool = [];
  for (var q = 0; q < list.length; q++) { if (list[q].main != null) pool.push(list[q]); }
  if (!pool.length) pool = list;
  var best = pool[0];
  for (var i = 1; i < pool.length; i++) { if (_elCollPriorityRank(pool[i].stock) < _elCollPriorityRank(best.stock)) best = pool[i]; }
  return best.key;
}
// 移行用（案あ 2026-08-19 ユーザー決定）: 旧ルール準拠の自動選抜＝「早い方／同時刻なら（）外想定損益が小さい方（未達は後回し）」。
function _elCollAutoPickKey(list) {
  if (!list || !list.length) return null;
  // ⚠️母数はまず「想定損益を持つ記録」に絞る。ここを絞らずに最早分だけで選ぶと、グループ先頭が未達だった場合に
  //   未達が枠を取り、同じグループの実損益（例: +8,000円）が丸ごと合計から消える。
  //   旧実装は main無しが絡むペアを除外対象にしなかった＝金額を落とさなかったので、これは退行になる。
  var pool = [];
  for (var q = 0; q < list.length; q++) { if (list[q].main != null) pool.push(list[q]); }
  if (!pool.length) pool = list;   // 全員未達ならその中から
  var t0 = pool[0].min, best = null;   // listはmin昇順なのでpoolも昇順
  for (var i = 0; i < pool.length && pool[i].min === t0; i++) {
    var m = pool[i];
    if (!best) { best = m; continue; }
    if (m.main != null && best.main != null && m.main < best.main) best = m;   // 同時刻は（）外想定損益が小さい方
  }
  return best ? best.key : pool[0].key;
}
// 選抜ラジオ〇（選択中＝赤丸／選抜待ち＝赤リング／未達＝破線の輪郭）。単独記録・saveが無い読み取り専用の呼び出しはnull 2026-08-19。
function _elCollPickNode(data, r, save, scope) {
  if (!save || !_elCollGroupOf(data, r, scope)) return null;
  var on = _elCollMarked(data, r, scope);
  var pend = _elCollPending(data, r, scope);
  var _nk2 = _elCollNaKind(data, r, scope), isNa = !!_nk2;
  var _go = function(e) { if (e && e.stopPropagation) e.stopPropagation(); _elCollSetPick(save, data, r, scope); };
  return React.createElement("span", {
    role: "radio", "aria-checked": on ? "true" : "false", tabIndex: 0,
    title: on ? (((_elCollGroupOf(data, r, scope) || {}).autoPri) ? "まだ選ばれていないので、早い時刻の記録として仮に合計に算入中（押すと選び直せます）" : "この記録を合計に算入中（押すと選び直せます）")
      : (_nk2 === "miss" ? "未達。選ぶとこの枠は0円として確定します"
      : _nk2 === "ref" ? "（）外の想定損益が無い記録。選ぶとこの枠の（）外合計は0円になります"
      : "この記録を合計に算入する"),
    onClick: _go,
    onKeyDown: function(e) { if (e && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); _go(e); } },
    style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 15, height: 15, borderRadius: "50%",
      border: "2px " + (isNa ? "dashed" : "solid") + " " + (on ? "#DC2626" : pend ? "#EF4444" : "#C9BCA4"),
      background: "#fff", boxShadow: (pend && !on) ? "0 0 0 3px #FEE2E2" : "none",
      cursor: "pointer", verticalAlign: "middle", marginLeft: 3, flexShrink: 0, boxSizing: "border-box" }
  }, on ? React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: "#DC2626" } }) : null);
}
// 明細行用の時間かぶり小バッジ。選抜待ち＝赤「未選択」／選抜された側＝「※被り有」／落ちた側＝「被り除外」。
// 未達（EP未到達＝建玉なし）はグレーの「未達」を**併記**する（案4 2026-08-19）＝選べるが特別、が文字でも分かるように。
// 単独記録（奪い合い無し）はnull。2026-07-07両側可視化→07-08 早い方を残す方式→2026-08-19 手動選抜へ。
// opts.hideKeep=true で「※被り有」を出さない。選抜ラジオ〇とグループ見出し（算入 ● 銘柄名）がある表では
// 選抜済みであることが二重に伝わるため（2026-08-19 ユーザー指示「選抜された記録は※被り有と表記しなくていい」）。
var _EL_COLL_HIDE_KEEP = { hideKeep: true };
// ===== 🛡 危機一髪 2026-11-29（ユーザー要望「エントリーの仕方次第ではあわや大損失だった記録が分かるように」）=====
// もう一方の入り方の想定損益（1000株換算）が −大損失の線 以下なのに、実際（今の想定損益・スルー/×見送り/未達は0円）は線より上の記録。
//   もう一方＝ふつうの記録：確度A（基準ラインで即指値・確定待ちなし・分割なし・1000株）／スルー：記録の確度どおり（E→A・F→B＝1000株）。どちらも×宣言は無視（入っていたら）。
//   線＝設定 custom.bigLossYen（既定20000円・🛡タブで変更）。対象は全記録（選定外・仮シグナル・被り選外も）。合計には影響しない（札と集計だけ）。
function _elBigLossTh(data) { var v = data && data.custom ? Number(data.custom.bigLossYen) : NaN; return (isNaN(v) || v <= 0) ? 20000 : v; }
var _EL_BIGAV_CACHE = (typeof WeakMap !== "undefined") ? new WeakMap() : null;
// 2026-11-29b 種類は記録フォームで手で選ぶ（signal.kiki＝["kd","miss"]・複数可・ユーザー指定）。ここは「候補」と金額を出す計算。
//   kd（確度を間違えれば）：確度Aなら kdAlt（×無視・1000株）。miss（スルー／見逃し・見送りしたが実エントリーしていたら）：スルーまたは実エントリーなしの記録で、記録の確度どおり（E→A・F→B・1000株・×無視）に入っていたら missAlt。
//   act＝今の想定損益（スルー・×見送りは0円・見送り/見逃しは仮想の額）。
function _elKikiAltOf(s, a, kd2, keepCe) {
  var alt = Object.assign({}, s, { passThrough: undefined, dShares: undefined, kakudo: kd2 || undefined, _bigAlt: true });
  if (!keepCe) { alt.ceOn = undefined; alt.bRatio = undefined; alt.ceTopPx = undefined; alt.ce2TopPx = undefined; alt.ce2Off = undefined; }
  var rr = _epResolve(alt, a);   // ×宣言は無視（入っていたら）：EPより手前の×を○に読み替える
  if (rr && rr.judge === "x") {
    for (var j = 0; j < rr.epIdx; j++) { var nk = "nextExp" + (j + 1); if (alt[nk] === "×") alt[nk] = "○"; }
    if (alt.os1Exp === "×") alt.os1Exp = "○"; if (alt.os2Exp === "×") alt.os2Exp = "○";
  }
  var p = _elHoldFinalParts(alt, a, Infinity);
  return p ? p.main : null;
}
function _elBigAvoidVals(sig) {   // sig＝記録（同じ物なら覚えておく）
  if (!sig || typeof sig !== "object") return null;
  var c = _EL_BIGAV_CACHE ? _EL_BIGAV_CACHE.get(sig) : null;
  if (c) return c.v;
  var out = null, s = _compatSignal(sig);
  try {
    var a = _epIsV2(s) ? _epOwnAlpha(s) : null;
    if (a != null && !isNaN(Number(a))) {
      var thru = s.passThrough === true, noEnt = !thru && s.entered !== true, kd = s.kakudo;
      var kdM = kd === "E" ? "A" : kd === "F" ? "B" : kd;
      var kdAlt = thru ? null : _elKikiAltOf(s, a, "A", false);
      var missAlt = (thru || noEnt) ? _elKikiAltOf(s, a, kdM, true) : null;
      var actV = 0;
      if (!thru && !_epIsXSkip(s, a)) { var pm = _elHoldFinalParts(s, a, Infinity); actV = (pm && pm.main != null) ? pm.main : 0; }
      out = { kdAlt: kdAlt, missAlt: missAlt, act: actV, thru: thru, noEnt: noEnt, kdM: kdM || "A" };
    }
  } catch (e) { out = null; }
  if (_EL_BIGAV_CACHE) _EL_BIGAV_CACHE.set(sig, { v: out });
  return out;
}
// 候補：{ kd:true/false, miss:true/false, v } ・どちらも外れれば null
function _elBigAvoid(data, s) {
  var v = _elBigAvoidVals(s); if (!v) return null;
  var th = _elBigLossTh(data);
  var kd = v.kdAlt != null && v.kdAlt <= -th && v.act > -th, miss = v.missAlt != null && v.missAlt <= -th;
  return (kd || miss) ? { kd: kd, miss: miss, v: v } : null;
}
// 手で選んだ種類（signal.kiki）
// 危機一髪のロゴ（ひびの入った緑の盾・案A）2026-11-29d ユーザー選択。表・カレンダー・早見表・タブはこのロゴだけ（文字なし）。
function _elKikiLogo(sz, title, key) {
  sz = sz || 14;
  return React.createElement("svg", { key: key, viewBox: "0 0 24 24", width: sz, height: sz, style: { display: "inline-block", verticalAlign: "middle", flexShrink: 0 }, "aria-label": "危機一髪" },
    title ? React.createElement("title", null, title) : null,
    React.createElement("path", { d: "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z", fill: "#14B8A6", stroke: "#0F766E", strokeWidth: 1.2, strokeLinejoin: "round" }),
    React.createElement("path", { d: "M12.5 3.5 10.5 8l3 2.5-2.5 4 1.5 3", fill: "none", stroke: "#fff", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }));
}
function _elKikiOf(s) { var k = s && s.kiki; return Array.isArray(k) ? k.filter(function(x) { return x === "kd" || x === "miss"; }) : []; }
// 2026-11-29e 見逃しは日付でなく記録ごとの選択に（ユーザー決定・全記録）：signal.missed===true＝見逃し（気づかなかった）／それ以外の実エントリーなし＝見送り（入りたかったが自信がなくやめた）。どちらも仮想で合計に入る。スルー＝失敗しそうと判断してやめた（合計に入らない）。
var _EL_MISS_ANA_SINCE = "2026-12-01";   // 見逃しの分析（月間・週間の件数・コスト・理由なし、危機一髪の見逃しの件数・候補、これから作る見逃しの分析）は12/1以降の記録だけ 2026-11-29
function _elMissWord(s, date) { return (s && s.passThrough === true) ? "スルー" : _elSelOutSkip(s) ? "Eできず" : ((s && s.missed === true) ? "見逃し" : "見送り"); }   // 2026-12-02c 選定外の実エントリーなし＝「選定外のためEできず」
function _elKikiTip(s, kind, date) {
  var v = _elBigAvoidVals(s); if (!v) return "🛡 危機一髪";
  if (kind === "kd") return "🛡 危機一髪（確度）：確度A（基準ラインで即指値・1000株）なら " + (v.kdAlt == null ? "—" : _elPnlFmt(Math.round(v.kdAlt))) + "／実際 " + _elPnlFmt(Math.round(v.act));
  return "🛡 危機一髪（" + _elMissWord(s, date) + "）：実エントリーしていたら（確度" + v.kdM + "・1000株） " + (v.missAlt == null ? "—" : _elPnlFmt(Math.round(v.missAlt)));
}
function _elKikiBadge(s, kind, date) {
  if (_elKikiOf(s).indexOf(kind) < 0) return null;
  return React.createElement("div", { key: "kiki_" + kind, title: _elKikiTip(s, kind, date), style: { marginTop: 2, lineHeight: 1 } }, _elKikiLogo(16, _elKikiTip(s, kind, date)));
}
// 日ごとの件数（手で選んだ記録・カレンダー・早見表用）。charts が変わるまで覚えておく。
var _EL_BIGAV_DAY = { charts: null, map: null };
function _elBigAvoidDayMap(data) {
  var ch = (data && data.charts) || {};
  if (_EL_BIGAV_DAY.charts === ch && _EL_BIGAV_DAY.map) return _EL_BIGAV_DAY.map;
  var m = {};
  Object.keys(ch).forEach(function(ck) {
    var c = ch[ck], i = ck.lastIndexOf("_"); if (!c || !Array.isArray(c.signals) || i < 0) return;
    var st = ck.slice(0, i), d = ck.slice(i + 1);
    c.signals.forEach(function(sg) { if (_elKikiOf(sg).length) { var o = m[d] || (m[d] = { n: 0, by: {} }); o.n++; o.by[st] = (o.by[st] || 0) + 1; } });
  });
  _EL_BIGAV_DAY = { charts: ch, map: m };
  return m;
}
function _elBigAvoidMark(n, title) {
  if (!n) return null;
  return React.createElement("span", { title: title || ("危機一髪 " + n + "件"), style: { display: "inline-flex", alignItems: "center", gap: 1, fontSize: 10, fontWeight: 800, color: "#0F766E", whiteSpace: "nowrap", flexShrink: 0 } }, _elKikiLogo(12), n > 1 ? String(n) : null);
}
// 2026-11-26 時間被りの合計除外を「全銘柄で見たグループがあればそれ・無ければ銘柄の中」で判定（早見表の額を全銘柄の結果にそろえる・ユーザー指示）
function _elCollExclMixed(data, stock, date, s) {
  var st = _elCollisionExcludedSet(data, null), k = _elCollKey(stock, date, s);
  if (st.groupOf[k]) return !!st.excluded[k];
  return _elCollExcludedSig(data, stock, date, s, stock);
}
// 2026-11-26 選定外（合計に入らない）記録が、合計に入っている記録の保有中に出ていたか（＝選定でも入れなかった枠）。当たった相手の枠を返す・無ければ null。
//   スルー・仮シグナルは見ない。合計・優先の選択には影響しない（札を出すだけ）。
function _elCollOutHit(data, stock, date, sig) {
  if (!sig || !date) return null;
  var s = _compatSignal(sig);
  if (!_epIsV2(s) || s.passThrough === true || (typeof _elIsProvisional === "function" && _elIsProvisional(s))) return null;
  if (_elInclTotalAmt(data, { stock: stock, date: date, signal: s })) return null;
  var me = _elCollEntry(data, stock, date, sig, 15, null, true);
  if (!me) return null;
  var st = _elCollisionExcludedSet(data, null), arr = st.byDay[date] || [];
  for (var i = 0; i < arr.length; i++) { var e = arr[i]; if (e.key !== me.key && !st.excluded[e.key] && e.min <= me.exitMin && me.min <= e.exitMin) return e; }
  return null;
}
// 早見表の想定損益の下に出す小さな札（その銘柄・その日の 被り選外N件／選定外の被りN件）2026-11-26
function _elCollDayMiniNode(data, stock, date, signals) {
  var nx = 0, no = 0, st = _elCollisionExcludedSet(data, null);
  (signals || []).forEach(function(sg) { var s = _compatSignal(sg); if (!s) return; if (st.excluded[_elCollKey(stock, date, s)]) nx++; else if (_elCollOutHit(data, stock, date, sg)) no++; });
  var nb = 0; (signals || []).forEach(function(sg) { if (_elKikiOf(sg).length) nb++; });   // 🛡 危機一髪 2026-11-29
  if (!nx && !no && !nb) return null;
  var _b = function(k, t, ttl) { return React.createElement("span", { key: k, title: ttl, style: { fontSize: 8.5, fontWeight: 800, color: "#6D28D9", background: "#F5F3FF", border: "1px solid #C4B5FD", borderRadius: 3, padding: "0 4px", whiteSpace: "nowrap", lineHeight: 1.5 } }, t); };
  return React.createElement("div", { style: { display: "flex", gap: 3, flexWrap: "wrap" } },
    nx ? _b("x", "被り選外" + nx + "件", "時間被りでほかの記録が優先され、合計に算入しない記録（件数は残る）") : null,
    no ? _b("o", "選定外の被り" + no + "件", "選定外の記録で、合計に入る記録の保有中に出ていたもの（選定でも入れなかった枠）") : null,
    nb ? React.createElement("span", { key: "b", title: "危機一髪 " + nb + "件", style: { display: "inline-flex", alignItems: "center", gap: 2, fontSize: 9, fontWeight: 800, color: "#0F766E" } }, _elKikiLogo(13), nb > 1 ? String(nb) : null) : null);
}
function _elCollMarkNode(data, r, scope, opts) {
  return _elCollMarkNode0(data, r, scope, opts);   // 🛡 危機一髪の札は 2026-11-29b に E確度・エントリー欄へ移した
}
function _elCollMarkNode0(data, r, scope, opts) {
  // 2026-11-26 銘柄別の表でも、全銘柄で見て合計に入らない（ほかの銘柄の記録が選ばれた）記録は「被り選外」を出す（ユーザー指示「算入外だと分かるように」）
  if (scope && _elCollExcluded(data, r, null)) scope = null;
  var _g = _elCollGroupOf(data, r, scope);
  if (!_g) {
    // 2026-11-26 選定外の記録が合計に入る記録の保有中に出ていたら「被り（選定外）」
    var _oh = (r && r.signal) ? _elCollOutHit(data, r.stock, r.date, r.signal) : null;
    if (!_oh) return null;
    return React.createElement("div", { style: { marginTop: 1 } }, React.createElement("div", {
      title: "選定外の記録。この時間は " + _oh.stock + " " + (_oh.time || "") + "（合計に入る記録）を保有中＝選定でも入れなかった枠",
      style: { marginTop: 1, marginRight: 2, fontSize: 8, fontWeight: 800, color: "#6D28D9", background: "#F5F3FF", border: "1px dashed #C4B5FD", borderRadius: 3, padding: "0 3px", display: "inline-block", whiteSpace: "nowrap", lineHeight: 1.5 } }, "被り（選定外）"));
  }
  var _n = _g.members.length, _bs = [];
  var _mk = function(k, txt, col, bg, bd, ttl) {
    return React.createElement("div", { key: k, title: ttl,
      style: { marginTop: 1, marginRight: 2, fontSize: 8, fontWeight: 800, color: col, background: bg, border: "1px solid " + bd,
        borderRadius: 3, padding: "0 3px", display: "inline-block", whiteSpace: "nowrap", lineHeight: 1.5 } }, txt);
  };
  if (_elCollPending(data, r, scope)) {
    _bs.push(_mk("p", "未選択", "#B91C1C", "#FEF2F2", "#FCA5A5",
      "選抜待ち: 同じ枠を奪い合う記録が" + _n + "件あります。1件選ぶまで、この組は全員が合計に入りません（件数は残ります）"));
  } else if (_elCollMarked(data, r, scope)) {
    if (!(opts && opts.hideKeep)) _bs.push(_mk("k", "※被り有", "#B45309", "#FEF3C7", "#FCD34D",
      "時間かぶり" + _n + "件のうち、この記録を算入に選抜しています。ほかは合計から除外（件数は残ります）"));
  } else if (_elCollExcluded(data, r, scope)) {
    _bs.push(_mk("d", "被り選外", "#6D28D9", "#F5F3FF", "#C4B5FD",
      "時間被り" + _n + "件のうち別の記録が優先されているため、この記録は合計に算入しない（件数は残ります）"));
  }
  var _nk = _elCollNaKind(data, r, scope);
  if (_nk === "miss") {
    _bs.push(_mk("n", "未達", "#64748B", "#F1F5F9", "#CBD5E1",
      "未達（EPに到達せず建玉なし）。選抜はできますが、選ぶとこの枠は0円として確定します"));
  } else if (_nk === "ref") {
    _bs.push(_mk("n", "想定なし", "#64748B", "#F1F5F9", "#CBD5E1",
      "EPには到達しているが（）外の想定損益が無い記録。選抜はできますが、選ぶとこの枠の（）外合計は0円になります（（）内の参考値は従来どおり集計されます）"));
  }
  return _bs.length ? React.createElement("div", { style: { marginTop: 1 } }, _bs) : null;
}
// EntryLogCard用: 選抜グループの状況を1行で示す。dataが無い呼び出し（app-02/04のα直指定カード）はnull。
function _elCollPairNode(data, r, scope) {
  if (!data || !r || !r.signal) return null;
  var inf = _elCollisionExcludedSet(data, scope).info[_elCollKey(r.stock, r.date, r.signal)];
  if (!inf) return null;
  var isKeep = inf.role === "keep", isPend = inf.role === "pending";
  var col = isPend ? "#B91C1C" : isKeep ? "#B45309" : "#64748B";
  var bg = isPend ? "#FEF2F2" : isKeep ? "#FFFBEB" : "#F8FAFC";
  var bd = isPend ? "#FCA5A5" : isKeep ? "#FCD34D" : "#E2E8F0";
  var txt;
  if (isPend) {
    txt = "選抜待ち: 同じ枠を奪い合う記録が" + inf.n + "件。1件を選ぶまで、この組は全員が合計に入りません（この記録＝" + _elPnlFmt(inf.own) + "）";
  } else {
    var _oth = "同日" + (inf.oTime || "—") + "の" + inf.oStock + "（" + _elPnlFmt(inf.oMain) + "）" + (inf.n > 1 ? "ほか" + (inf.n - 1) + "件" : "");
    txt = (isKeep ? "※被り有: " : "被り除外: ") + _oth + "と同じ枠＝" +
      (isKeep ? "この記録（" + _elPnlFmt(inf.own) + "）を算入に選抜中" : "この記録（" + _elPnlFmt(inf.own) + "）は合計額に入れない（件数は残る）");
  }
  return React.createElement("div", { style: { fontSize: 9, fontWeight: 600, color: col, background: bg, border: "1px solid " + bd,
    borderRadius: 4, padding: "2px 6px", marginBottom: 6, lineHeight: 1.4 } }, txt);
}
// ===== 同値除外損益（OS値＝α値）2026-07-20 =====
// 2026-08-05u 表示名を「指値同値」→「同値除外損益」に変更（ユーザー指示）。
//   **内部の識別子（_elFillRisk/_elFillRiskRec/_elFillRiskNode/_friskN 等）は据え置き**＝
//   リネームの巻き添えで挙動が変わる箇所を作らないため。コード内の旧称コメントも履歴として残してある。
//   2026-08-05v **明細行の小バッジ(_elFillRiskNode)だけは「指値同値」のまま**（ユーザー判断「小バッジは従来通りでいいや」）。
//   ＝列見出し・セクション見出し・KPI副文言・説明文の4系統が「同値除外損益」、1記録に付く印だけ旧称、という住み分け。
// 予定EP（＝水準線＋採用α）にちょうど到達しただけで一度も上抜けなかった記録。
// 例: 予定EP3961で株価も3961まで上がって下落＝EP価格に触れただけなので、実際の指値注文は約定しなかった可能性がある。
// この記録を除いた「保守的な損益」を併記するための判定。判定基準はユーザー指定 2026-07-20:
//   _elOsMaxAll（OS1〜3高値の最大・アウトカム盲目）=== _epOwnAlpha（採用α）の「ちょうど一致」。
//   後の足でEPを上抜けた記録は「刺さった」とみなして対象外＝OS最大がαを超えていれば対象外。
// 実エントリー済み（_elIsEntered＝実際に約定した証拠）は対象外＝仮想損益（見送り等のシミュレーション値）にだけ効かせる。
// ⚠️**×見送り（judge="x"＝EPより手前の足で期待度×を宣言した記録）も対象外** 2026-08-31
//   （ユーザー指摘「これ、指値同値ではないのでは？ EPに到達した時点で期待度が×だよ」）。理由は2つ:
//   ①×を宣言した時点で指値は出していない＝「EP価格に触れただけで約定しなかったかも」という懸念自体が成り立たない。
//   ②_elTotAccum が `if (_epIsXSkip(s, a)) return;` で×見送りを想定損益へ一切算入しない＝除外しても**差額は必ず0円**。
//     それでいて「同値」列の件数だけが増えるので、除外の効き目を過大に見せていた。
//   判定は _epIsXSkip（＝_epResolve の judge）。⚠️os===α を確かめた**後**に呼ぶ＝_epResolve の再計算を該当記録だけに限定するため。
//   ※os===α なら必ずEPには到達している（h>=α のレグが在る）＝ここに来る judge は "ok" か "x" の2択で "miss" は有り得ない。
// 時間かぶり(_elCollisionExcludedSet)と違い「記録単体で完結する判定」なのでセット構築もmemoも不要（毎回の再計算が安い）。
// 配線は時間かぶりと同じ線引き＝「表示総計」のみ。α総当たり/理想α系(_elIdealAlphaV2/_elBaseAlphaEval等)には付けない。
// ⚠️これは**この関数(_elFillRisk)の配線の話**。「α総当たり表は指値同値を無視している」という意味ではない 2026-08-07。
//   α詳細表は掃引αごとに判定し直す専用版 _elFillEqAt(app-06) を使い、2026-08-02eで評価へ昇格済み。
//   2026-08-10 ユーザー決定で**全列除外**へ＝到達/E成立/利確/損切り/想定損益(平均・中央・Σ)/勝ち負け平均のどの母数にも入れず、
//   件数だけ「同値」列に出す（_elH2EvalByFn の第4引数 fillEqSkip・app-06）。旧2026-08-02e〜09は想定損益にだけ0円算入だった。
function _elFillRisk(s, item) {
  // 2026-10-04 「OS最大＝EP」は _epResolve(_epHit) の時点で未約定(miss)になり、金額は全集計に入らない。
  //   この関数は「その同値に該当した記録」を数える・印を付ける・仮想損益(_elFillEqPnl)を出すための検出に役割を変えた（ユーザー指定「何件・何円だったか表示」）。
  if (!s) return false;
  if (_elIsEntered(s, item)) return false;
  var _real = (item && item.pnl != null) ? Number(item.pnl) : (s.realizedPnl != null ? _elSignedVal(s.realizedPnl, s.realizedPnlSign) : null);
  if (_real != null) return false;
  var a = _epOwnAlpha(s), os = _elOsMaxAll(s);
  if (a == null || os == null) return false;
  if (Number(os) !== Number(a)) return false;
  return !_elFillEqLoose(function() { return _epIsXSkip(s, a); });   // ×見送り＝指値を出していないので対象外 2026-08-31（同値でも到達と見なす仮想判定で×を見る）
}
// 同値に該当した記録を「もし約定していたら」の想定損益（手じまい基準・（）外main）。該当しない/確定しないなら null。表示専用。
function _elFillEqPnl(s, alpha, cutLine) {
  var fp = _elFillEqLoose(function() { return _elHoldFinalParts(s, alpha, cutLine); });
  return (fp && fp.main != null) ? fp.main : null;
}
// 該当記録の件数と仮想損益の合計。getAlpha(r)/getCut(r) は _elTotAccum の alpha/cut と同じ getter。{n, sum, cnt}（cnt＝仮想損益が確定した件数）
function _elFillEqStats(recs, getAlpha, getCut) {
  var o = { n: 0, sum: 0, cnt: 0 };
  (recs || []).forEach(function(r) {
    if (!_elFillRiskRec(r)) return;
    o.n++;
    var p = _elFillEqPnl(r.signal, getAlpha(r), getCut(r));
    if (p != null) { o.sum += p; o.cnt++; }
  });
  return o;
}
// r={stock,date,signal,item} 版と件数版（KPI/セクション表示用）。
function _elFillRiskRec(r) { return !!(r && r.signal && _elFillRisk(r.signal, r.item)); }
function _elFillRiskCountRecs(recs) { var n = 0; (recs || []).forEach(function(r) { if (_elFillRiskRec(r)) n++; }); return n; }
// ===== 指値同値の記録行の見せ方 2026-10-05（ユーザー相談の結果）=====
// 指値同値＝OS最大がEPとちょうど同値＝未約定。金額には入らないが、「もし約定していたら」を同値行にも出す:
//   ①E欄＝「同値」（旧: 未達）②想定損益＝仮約定の金額＋グレードを浅い破線枠＋「参考」ラベル ③OS・損益詳細(EP/H1/H2)＝仮約定で計算して薄く
//   ④行全体＝灰色＋斜線 ⑤時間セルの左に「合計外」バッジ。合計・1日平均・グレード集計には従来どおり入らない（_elFillEqLoose内の表示専用計算）。
// 判定は記録単体(s, 採用α)で行う＝item(取引)を持たない描画部品(_epECell等)からも呼べるようにするため。α総当たりなど採用α以外のαで呼ばれたときは対象外。
//   ⚠️旧システム枠(記録帳8/19以前・_EP_EQ_LOOSE=true)は同値も到達＝対象外。
function _elEqSelf(s, alpha) {
  if (_EP_EQ_LOOSE || !s || alpha == null || alpha === "") return false;
  if (Number(alpha) !== Number(_epOwnAlpha(s))) return false;
  return _elFillRisk(s, null);
}
function _elEqRow(r) { return !_EP_EQ_LOOSE && !!(r && r.signal && _elFillRiskRec(r)); }
// 仮約定の金額セル用の枠: 浅い破線＋「参考」ラベル（実際の想定損益と一目で区別）
function _elEqRefBox(node) {
  return React.createElement("div", { title: "指値同値＝未約定。『もし約定していたら』の想定損益（参考）。合計には入っていません", style: { display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1.15,
    border: "1px dashed #5DCAA5", borderRadius: 6, padding: "1px 5px", background: "#F0FDFA" } },
    React.createElement("span", { style: { fontSize: 8, fontWeight: 800, color: "#0F6E56", letterSpacing: "0.5px" } }, "参考"),
    React.createElement("span", { style: { opacity: 0.85 } }, node));
}
// 明細行用の小バッジ（該当記録に「指値同値」）。対象外はnull。
// 配線＝記録の明細表5つ全部（時間セルの被り除外バッジ_elCollMarkNodeの直後に同じ並びで置く）2026-07-25 ユーザー指示「この表でも指値同値は表示されるようにして」:
//   記録帳の記録一覧(app-06)／日別ページの🎯エントリー記録(app-02 EntrySignalSection)／今週の損益データ(app-02 WeeklyPnlPanel)／日別ページ 取引タブのエントリー記録・💰損益タブの記録表(app-04 DayView)。
function _elFillRiskNode(r) {
  if (!_elFillRiskRec(r)) return null;
  return React.createElement(React.Fragment, null,
    React.createElement("span", { style: { fontSize: 9, fontWeight: 700, color: "#0F6E56", background: "#E1F5EE", border: "1px solid #5DCAA5", borderRadius: 4, padding: "1px 4px", marginLeft: 3, whiteSpace: "nowrap" } }, "指値同値"),
    _EP_EQ_LOOSE ? null : React.createElement("span", { title: "未約定のため合計・平均・グレードには入っていません", style: { fontSize: 9, fontWeight: 800, color: "#fff", background: "#6B7280", borderRadius: 4, padding: "1px 4px", marginLeft: 3, whiteSpace: "nowrap" } }, "合計外"));
}
// 同値除外損益の注記（案B、2026-10-04 ユーザー指定「該当記録がある日だけ表示」）。合計行のすぐ下に置く帯。
// recsM = その合計行に**実際に入っている記録**（算入フィルタ済み・時間かぶり除外済み）。aiAlpha/aiCut は合計行と同じ getter。
// 基準は _elTotAccum ＝想定損益列と同じ単一源なので、差額はそのまま「同値を除いたらいくら変わるか」になる。
// 0件なら null＝該当が無い日には出さない（案A「いつも表示」を採らない理由＝毎日「0件」の帯が並んでノイズになる）。
// 件数は recsM 基準＝**金額が実際に動く記録だけ**を数える。記録帳の「同値除外損益」列も同基準にそろえてある 2026-10-04。
// ⚠️**取引テーブルには出さない**＝あちらの母数は entered===true の記録だけで、
//   _elFillRisk が先頭で _elIsEntered を弾くので永久に0件。出しても常に同額の帯が増えるだけ。
function _elFillEqFootNode(recsM, aiAlpha, aiCut, days, base) {
  // 2026-10-04 役割変更: 同値は未約定(miss)として金額に入らなくなったので、帯は「該当N件・約定していたら±X円（未算入）」を見せる。
  // 2026-10-05 ユーザー指示「もともとの記録との合計額を表示して」: 帯の金額は**同値分だけでなく、元の合計に同値分を足した合計**（（）内＝△も保有した場合の合計も同様）。同値分単体は小書きで併記。
  //   base＝{sum,cnt,ref,refCnt}（呼び出し側が合計行に出している想定損益(（）外)と（）内の差分）。省略時は recsM から _elTotAccum で算出（合計行と同じ単一源）。
  var _st = _elFillEqStats(recsM, aiAlpha, aiCut);
  if (!_st.n) return null;
  var _b = base || (function() {
    var t = _elTotAccum(recsM, { signal: function(r) { return r.signal; }, alpha: aiAlpha, cut: aiCut });
    return { sum: t.hold2, cnt: t.hold2Cnt, ref: t.hold2Ref, refCnt: t.hold2RefCnt };
  })();
  var _pill = function(txt, k) { return React.createElement("span", { key: k, style: { fontSize: 9.5, fontWeight: 700, color: "#0F6E56", background: "#fff", border: "1px solid #9FDCC4", borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" } }, txt); };
  var _amt = null;
  if (_st.cnt > 0) {
    var _tot = (_b.sum || 0) + _st.sum, _totCnt = (_b.cnt || 0) + _st.cnt;
    var _gv = (days && days > 0) ? Math.round(_tot / days) : _tot;
    var _g = _profitGradeFromPnl(_gv, _totCnt);
    _amt = React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" } },
      React.createElement("span", { style: { fontSize: 9.5, fontWeight: 700, color: "#0F6E56" } }, "合計"),
      React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" } },
        _g ? _elGradeBadge18(_g) : null,
        React.createElement("span", { style: { fontWeight: 800, fontSize: 11.5, color: _elPnlColor(_tot), fontVariantNumeric: "tabular-nums" } }, _elPnlFmt(_tot)),
        _elHold2RefSuffix(_tot, _b.ref, _b.refCnt, days)),
      React.createElement("span", { title: "同値の記録がもし約定していたらの想定損益（手じまい基準）。上の合計に足したものが左の合計です", style: { fontSize: 9.5, fontWeight: 700, color: "#6B7280" } }, "（同値分 " + _elPnlFmt(Math.round(_st.sum)) + "）"));
  } else {
    _amt = React.createElement("span", { style: { color: "#9CA3AF", fontWeight: 700 } }, "—");
  }
  return React.createElement("div", { key: "fqfoot", style: { display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap",
    padding: "4px 10px", background: "#E1F5EE", border: "1px solid #5DCAA5", borderRadius: 6, marginTop: 4,
    fontSize: 10.5, fontWeight: 800, color: "#0F6E56" } },
    React.createElement("span", { title: "EP＝OS最大（ちょうど同値）＝最終EPに触れただけで上抜けなかった記録。未約定として想定損益には入れていません。金額は『もし約定していたら』の想定損益の合計" }, "🎯 指値同値 約定していたら"),
    _amt,
    _pill(_st.n + "件・未約定扱い", "n"));
}
// 1日1セル用の小さな同値表示 2026-10-19（日別ページの銘柄早見表・ユーザー要望「早見表にも同値指値を」）。
//   「同値N件 参考±X円」＝その日の算入記録（_elCalcChartGradesと同じ絞り＝_elInclTotal・時間かぶり除外）のうち指値同値（未約定）の件数と、
//   もし約定していたらの想定損益（_elFillEqPnl＝帯_elFillEqFootNodeと同じ単一源）。合計・グレードには入れない。0件ならnull。
function _elFillEqMiniNode(signals, cutLine, exclFn, itemOf) {
  var n = 0, sum = 0, cnt = 0, _c = cutLine != null ? cutLine : 15;
  (signals || []).filter(function(sig) { return _elInclTotal(sig); }).forEach(function(sig) {
    var s = _compatSignal(sig);
    if (exclFn && exclFn(s)) return;
    if (!_elFillRisk(s, itemOf ? itemOf(s) : null)) return;
    n++;
    var p = _elFillEqPnl(s, _epOwnAlpha(s), _c);
    if (p != null) { sum += p; cnt++; }
  });
  if (!n) return null;
  return React.createElement("span", { title: "指値同値＝OS最大が最終EPとちょうど同値＝未約定。想定損益・グレードには入っていません。金額は『もし約定していたら』の想定損益（参考）",
    style: { display: "inline-flex", alignItems: "center", gap: 3, fontSize: 9.5, fontWeight: 700, color: "#0F6E56", background: "#E1F5EE", border: "1px dashed #5DCAA5", borderRadius: 4, padding: "0 5px", whiteSpace: "nowrap", lineHeight: 1.6 } },
    "同値" + n + "件",
    cnt ? React.createElement("span", { style: { color: _elPnlColor(sum) } }, "参考" + _elPnlFmt(sum)) : null);
}
// 合計行の共通集計: EP損益(AB込み)・H1(_elHold1TotParts)・H2(_elHoldFinalParts)・実現損益。
// get={signal,alpha,cut,real?,realPair?,norm?,excluded?}。norm=値の正規化（株数→1000株換算等・省略時そのまま）。excluded=時間かぶり除外（表示総計のみ配線・trueの記録は金額もCntも全スキップ）。
// realPair(it)→_elRealPnlPair の戻り{real,per100,shares}（null可）2026-08-04。渡すと t.real（1000株換算合計＝従来値）に加えて
// t.realRaw（実額合計＝実額スケールのグレード用）と t.realHasShares（株数入りが1件でもあるか＝下段を出すか）も埋まる。realPair指定時はrealを見ない。
function _elTotAccum(items, get) {
  var nm = get.norm || function(it, v) { return v; };
  var t = { real: null, realRaw: null, realHasShares: false, realCnt: 0, plan: null, planCnt: 0, planStop: false,
    planAB: null, planABCnt: 0, planRef: null, planRefCnt: 0, holdPlanCap: null, holdCnt: 0, holdAB: null, holdABCnt: 0,
    holdRef: null, holdRefCnt: 0, hold2: null, hold2Cnt: 0, hold2Ref: null, hold2RefCnt: 0,
    holdRaw: null, holdPlanStopDiff: false };
  (items || []).forEach(function(it) {
    var s = get.signal(it), a = get.alpha(it), c = get.cut(it);
    if (!s) return;
    // 2026-07-18g 要審議も合計損益に算入（見送りと同じ無エントリー扱い＝×宣言が無ければ仮想損益で（）内）。旧＝ここでreturn除外していた（2026-07-14c）
    // 仮シグナルは金額に入れない 2026-09-22。ここで止めるのは、母数の作り方が呼び出し元ごとに違うため
    // （_elInclTotal由来のプールもあれば _elInclData由来＝分析母数のプールもある）。1箇所で保証しないと
    // 分析母数から金額を出しているKPI（📡シグナル総合のRN/浮き足など）に仮の金額が漏れる。
    // 既存記録には provisional が無いので、この行で既存の数字は変わらない。
    // 算入銘柄フィルタ 2026-10-01: 選外の銘柄は金額に入れない。件数系は呼び出し元が recs をそのまま使うので影響しない。
    // it.stock が無い呼び出し（銘柄が決まらない集計）は素通し＝過剰除外を避ける。
    // get.ignoreAmt=true なら算入銘柄フィルタを外す（銘柄タブの自銘柄の損益・「選定外の記録」の参考表示用 2026-10-05）。合計を出す呼び出しには付けないこと。
    if (!get.ignoreAmt && !_EL_AMT_BYPASS && it && it.stock && !_elAmtStockOk(it.stock, it.date)) return;
    if (_elIsProvisional(s)) return;
    if (get.excluded && get.excluded(it)) return;
    var isAB = s.difficulty === "A" || s.difficulty === "B";
    if (get.realPair) {
      var pr = get.realPair(it);
      if (pr && pr.real != null) {
        t.realRaw = (t.realRaw || 0) + pr.real;
        t.real = (t.real || 0) + (pr.per100 != null ? pr.per100 : pr.real);   // 株数未入力は換算しようがないので実額をそのまま足す（従来と同じ）
        t.realCnt++;
        if (pr.shares > 0) t.realHasShares = true;
      }
    } else if (get.real) { var rv = get.real(it); if (rv != null) { t.real = (t.real || 0) + rv; t.realCnt++; } }
    // EP×（×見送り）→ EP/H1/H2とも完全に算入無し（参考にも入れない）。
    if (_epIsXSkip(s, a)) return;
    var pp = _elDynPlanned(s, a, c); var ppN = pp != null ? nm(it, pp) : null;
    if (ppN != null) {
      if (_epIsTriEntry(s, a)) {
        // EP-OS△（△の確信度でエントリー）→ EP損益は（）内（参考）のみ・（）外は0（H1/H2の△と同様）。
        t.planRef = (t.planRef || 0) + ppN; t.planRefCnt++;
      } else {
        t.plan = (t.plan || 0) + ppN; t.planCnt++;
        if (_elPlanIsStop(s, a, c)) t.planStop = true;
        if (isAB) { t.planAB = (t.planAB || 0) + ppN; t.planABCnt++; }
      }
    }
    // H1: 各表・早見表と同一基準（想定損切り→想定額キャップ・×/△/損切り済→想定額フォールバック・参考はキャップ後差分＝差0は算入しない。×は参考にも入れない）
    var hv = _elDynHold(s, a, c);
    if (hv != null) {
      var hvN = nm(it, hv);
      t.holdRaw = (t.holdRaw || 0) + hvN;
      var ps2 = _elPlanIsStop(s, a, c);
      var hCap = (ps2 && ppN != null) ? ppN : hvN;
      var _hx1 = _elH1ExpAt(s, a);   // H1保有ガバナンス＝次足期待度（採用αでは=s.holdExp）2026-07-06e
      if (_epIsTriEntry(s, a)) {
        // EP△（△確信度エントリー）→ H1も（）外0。○/△/損切り済は保有額を（）内（参考）へ。×/未設定は完全除外（1段下0を継承＝参考にも入れない）。
        if (_hx1 && _hx1 !== "×") { t.holdRef = (t.holdRef || 0) + hCap; t.holdRefCnt++; }
      } else {
        var _fbH = (_hx1 !== "○");  // ○以外（×/△/損切り済/未設定）は想定額へフォールバック。未設定=×扱い
        var m1 = (_fbH && ppN != null) ? ppN : hCap;
        t.holdPlanCap = (t.holdPlanCap || 0) + m1; t.holdCnt++;
        if (isAB) { t.holdAB = (t.holdAB || 0) + m1; t.holdABCnt++; }
        if ((_hx1 === "△" || _hx1 === "損切り済") && ppN != null && (hCap - ppN) !== 0) { t.holdRef = (t.holdRef || 0) + (hCap - ppN); t.holdRefCnt++; }  // △/損切り済のみ参考（×/未設定は無し）
        if (ps2 && ppN != null && hvN !== ppN) t.holdPlanStopDiff = true;
      }
    }
    var t2 = _elHoldFinalParts(s, a, c);
    if (t2.main != null) { t.hold2 = (t.hold2 || 0) + nm(it, t2.main); t.hold2Cnt++; }
    if (t2.ref != null) { t.hold2Ref = (t.hold2Ref || 0) + nm(it, t2.ref); t.hold2RefCnt++; }
  });
  return t;
}
// 詳細損益セル（EP/H1/最終の縦積み・（）外main＋（）内=△参考）。本日/今週/銘柄別今週の3表で共用＝_elTotAccumで全表と同一基準。recsMは被り除外後の記録・aiAlpha(r)/aiCut(r)=採用α/損切り・badgeFn(grade)=グレードバッジ・allMiss=全E未達でQ0。最終行＝想定損益列と同値。2026-07-10（2026-07-25「H２」→「最終」＝手じまいまでに拡張）。
function _elDetailPnlStackNode(recsM, aiAlpha, aiCut, badgeFn, allMiss, days) {
  if (!recsM || !recsM.length) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  var t = _elTotAccum(recsM, { signal: function(r) { return r.signal; }, alpha: aiAlpha, cut: aiCut });
  // allMissFirst=EP行のみ（旧EPセルはallMiss時に計画0でもQ0優先）。H1/H2は「値があれば値・無ければ参考/Q0/—」＝旧H1・最終セルと完全一致＝詳細のH2は想定損益列と常に同値。
  // 2026-08-05e 3行をgrid化し、（）も列として持たせて縦ぞろえする（ユーザー要望「（）内の金額なども
  // きれいに縦ぞろえがいいな。（）自体の位置なども」）。旧は行ごとのinline-flexで（）を額の後ろに
  // 直付けしていたため、額の桁数が違うと（の開始位置がずれていた。
  // 列 = ラベル / バッジ / 額 / （ / 参考バッジ / 参考額 / ）。額と参考額は右寄せ。参考が1つも無ければ3列。
  // H１行の上下罫線を途切れさせないため columnGap は 0 にして、余白はセル内のpaddingで作る。
  var defs = [
    { lbl: "EP：", main: (t.planCnt > 0 ? t.plan : null), cnt: t.planCnt, ref: t.planRef, refCnt: t.planRefCnt, mid: false, missFirst: true },
    { lbl: "H１：", main: (t.holdCnt > 0 ? t.holdPlanCap : null), cnt: t.holdCnt, ref: t.holdRef, refCnt: t.holdRefCnt, mid: true, missFirst: false },
    { lbl: "最終：", main: (t.hold2Cnt > 0 ? t.hold2 : null), cnt: t.hold2Cnt, ref: t.hold2Ref, refCnt: t.hold2RefCnt, mid: false, missFirst: false }   // 2026-07-25 「H２」→「最終」（手じまいまでに拡張＝EPの2本後で固定ではなくなったため）
  ];
  defs.forEach(function(d) {
    d.q0 = !!(d.missFirst && allMiss);
    // 旧 _elHold2RefSuffix(main, ref, refCnt) と同じ値＝main+ref。main無しの参考のみ行は旧実装どおり 0+ref。
    d.refVal = (!d.q0 && d.refCnt > 0 && d.ref != null) ? ((d.main != null ? d.main : 0) + d.ref) : null;
  });
  var hasRef = defs.some(function(d) { return d.refVal != null; });
  var _gv = function(v) { return (days && days > 0) ? Math.round(v / days) : v; };   // グレードは1日平均で判定（daysが来た時だけ）
  var cells = [];
  defs.forEach(function(d, i) {
    var bd = d.mid ? { borderTop: "1px solid #e0d8c8", borderBottom: "1px solid #e0d8c8" } : {};
    var _c = function(k, sty, child) {
      cells.push(React.createElement("span", { key: k + i, style: Object.assign({ whiteSpace: "nowrap", padding: "1px 0" }, bd, sty) }, child));
    };
    _c("l", { fontSize: 9, color: "#9A3412", fontWeight: 700, textAlign: "left", paddingRight: 3 }, d.lbl);
    if (d.q0 || (d.main == null && d.refVal == null)) {
      _c("f", { display: "inline-flex", alignItems: "center", gridColumn: "span " + (hasRef ? 6 : 2) }, (d.q0 || allMiss) ? _qZeroCell() : React.createElement("span", { style: { color: "#ccc" } }, "—"));
      return;
    }
    _c("b", { display: "inline-flex", alignItems: "center" }, d.main == null ? null : (function() { var g = _profitGradeFromPnl(_gv(d.main), d.cnt); return g ? badgeFn(g) : null; })());
    _c("a", { fontWeight: 700, color: _elPnlColor(d.main), justifySelf: "end" }, d.main == null ? null : _elPnlFmt(d.main));
    if (!hasRef) return;
    var v = d.refVal;
    _c("p", { color: "#9CA3AF", fontWeight: 600, paddingLeft: 3 }, v == null ? null : "（");
    _c("rb", { display: "inline-flex", alignItems: "center" }, v == null ? null : _elHoldGradeBadge(_profitGradeFromPnl(_gv(v), 1)));
    _c("ra", { fontWeight: 600, color: _elPnlColor(v), justifySelf: "end" }, v == null ? null : _elPnlFmt(v));
    _c("pc", { color: "#9CA3AF", fontWeight: 600 }, v == null ? null : "）");
  });
  return React.createElement("span", { style: { display: "inline-grid", gridTemplateColumns: hasRef ? "auto auto auto auto auto auto auto" : "auto auto auto", columnGap: 0, alignItems: "center", justifyItems: "start", lineHeight: 1.25, fontVariantNumeric: "tabular-nums" } }, cells);
}
// 理想α値（EP起算v2/v3対応・完全刷新 2026-06-13）: EP/H1/H2の各指標について、α候補(0〜50円1刻み)を
// 総当たりし合計が最大になるαを返す。各候補で _elTotAccum を回す＝合計行(EP損益/H1/H2)と完全一致。
// records=[{signal,...}]・cutFn(r)→損切り値。返り値 {ep,h1,h2,n}・各={maxA,maxSum,tgtA,tgtSum}。
//   maxA=その指標の合計が最大のα・tgtA=合計が目標額(既定2500円)以上になる最小のα(無ければmaxへフォールバック)。
function _elIdealAlphaV2(records, cutFn, target) {
  var tgt = target != null ? target : 2500;
  var _mk = function() { return { maxA: null, maxSum: null, tgtA: null, tgtSum: null }; };
  var R = { ep: _mk(), h1: _mk(), h2: _mk(), n: (records || []).length };
  var _cf = cutFn || function() { return 10; };
  _EL_IDEAL_ALPHAS.forEach(function(a) {
    var t = _elTotAccum(records, { signal: function(r) { return r.signal; }, alpha: function() { return a; }, cut: _cf });
    var vals = { ep: (t.planCnt > 0 ? t.plan : null), h1: (t.holdCnt > 0 ? t.holdPlanCap : null), h2: (t.hold2Cnt > 0 ? t.hold2 : null) };
    ["ep", "h1", "h2"].forEach(function(k) {
      var v = vals[k]; if (v == null) return;
      var p = R[k];
      if (p.maxSum == null || v > p.maxSum) { p.maxSum = v; p.maxA = a; }
      if (p.tgtA == null && v >= tgt) { p.tgtA = a; p.tgtSum = v; }
    });
  });
  ["ep", "h1", "h2"].forEach(function(k) { var p = R[k]; if (p.tgtA == null && p.maxA != null) { p.tgtA = p.maxA; p.tgtSum = p.maxSum; } });
  return R;
}
// 理想α表（銘柄別など）: groups=[{label,recs}]・cutFn(r)→損切り値。EP/H1/H2列×各「最大α/目標α＋損益」を表示。
function _elIdealAlphaTableV2(groups, cutFn, target) {
  var _fa = function(a) { return a == null ? React.createElement("span", { style: { color: "#ccc" } }, "—") : React.createElement("span", { style: { fontWeight: 700, color: "#0369A1" } }, a + "円"); };
  var _fp = function(v) { return v == null ? React.createElement("span", { style: { color: "#bbb", fontSize: 9 } }, "—") : React.createElement("span", { style: { fontSize: 9, fontWeight: 700, color: _elPnlColor(v) } }, _elPnlFmt(v)); };
  var _cell = function(o) {
    return React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.35, whiteSpace: "nowrap" } },
      React.createElement("div", null, React.createElement("span", { style: { fontSize: 8, color: "#94A3B8", marginRight: 2, fontWeight: 700 } }, "最大"), _fa(o.maxA), React.createElement("span", { style: { marginLeft: 3 } }, _fp(o.maxSum))),
      React.createElement("div", null, React.createElement("span", { style: { fontSize: 8, color: "#94A3B8", marginRight: 2, fontWeight: 700 } }, "目標"), _fa(o.tgtA), React.createElement("span", { style: { marginLeft: 3 } }, _fp(o.tgtSum))));
  };
  var _th = function(t) { return React.createElement("th", { style: { padding: "3px 6px", fontWeight: 700, color: "#0369A1", fontSize: 10, borderBottom: "2px solid #BAE6FD", textAlign: "center", whiteSpace: "nowrap" } }, t); };
  var rows = (groups || []).filter(function(g) { return g.recs && g.recs.length; }).map(function(g, gi) {
    var R = _elIdealAlphaV2(g.recs, cutFn, target);
    return React.createElement("tr", { key: gi, style: { borderBottom: "1px solid #dbeafe" } },
      React.createElement("td", { style: { padding: "3px 8px", fontWeight: 700, color: "#9A3412", fontSize: 11, whiteSpace: "nowrap" } }, g.label),
      React.createElement("td", { style: { padding: "3px 6px", textAlign: "center", borderLeft: "1px solid #dbeafe" } }, _cell(R.ep)),
      React.createElement("td", { style: { padding: "3px 6px", textAlign: "center", borderLeft: "1px solid #dbeafe" } }, _cell(R.h1)),
      React.createElement("td", { style: { padding: "3px 6px", textAlign: "center", borderLeft: "1px solid #dbeafe" } }, _cell(R.h2)));
  });
  if (!rows.length) return React.createElement("div", { style: { fontSize: 11, color: "#aaa", padding: "4px 0" } }, "対象記録なし");
  return React.createElement("div", { style: { overflowX: "auto" } },
    React.createElement("table", { style: { borderCollapse: "collapse", fontSize: 11, width: "100%" } },
      React.createElement("thead", null, React.createElement("tr", null, _th("銘柄"), _th("EP理想α"), _th("H1理想α"), _th("H2理想α"))),
      React.createElement("tbody", null, rows)));
}
// Hold2期待度（○のみ本合計（）外・△は（）参考・×と未設定は除外。2026-06-16: 参考役は△へ移管）
function _elH2ExpCounts(s) { return s.hold2Exp; }
function _elHoldGradeBadge(g) {
  if (!g || g === "Z") return null;
  var gs = _GRADE_STYLE[g] || _GRADE_STYLE.Z;
  return React.createElement("span", { key: "g", style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 13, height: 13, borderRadius: "50%", background: gs.bg, color: gs.color, border: "1px solid " + gs.border, fontWeight: 800, fontSize: 8, marginRight: 1, flexShrink: 0 } }, g);
}
// EP損益が損切りの場合のH損益セル: 「想定額（H額）」を両方ランク(grade)付きで表示（左=EP損益額そのまま・括弧内=H1/H2が損切りしていなかった場合の損益）。
function _elHoldStopPnlNode(planVal, holdPnl, key) {
  var _amt = function(v, k) {
    return React.createElement("span", { key: k, style: { display: "inline-flex", alignItems: "center" } },
      _elHoldGradeBadge(_profitGradeFromPnl(v, 1)),
      React.createElement("span", { key: "y", style: { color: v > 0 ? "#C0392B" : v < 0 ? "#1E8449" : "#888" } }, v.toLocaleString() + "円"));
  };
  return React.createElement("span", { key: key || "hp", style: { display: "inline-flex", alignItems: "center", fontVariantNumeric: "tabular-nums", fontWeight: 700, whiteSpace: "nowrap" } },
    _amt(planVal, "pv"),
    React.createElement("span", { key: "op", style: { color: "#888" } }, "（"),
    _amt(holdPnl, "hv"),
    React.createElement("span", { key: "cp", style: { color: "#888" } }, "）"));
}
// 損切り済みラベル「ー（損切り済）」（縦積み表では明細列に中央寄せで表示）。
function _elStopDoneLabel(key) {
  return React.createElement("span", { key: key || "sdl", style: { color: "#888", fontWeight: 700, whiteSpace: "nowrap" } }, "ー（損切り済）");
}
// 損切り行の明細「（高値→確定値/α値比）」を薄く(opacity .6)インライン描画。hs=対象signal(H2は_h2sig(s)を渡す)。中身無→null。
function _elHoldStopDetail(hs, alpha) {
  if (!hs) return null;
  var nodes = [];
  if (hs.holdHighVal != null) nodes.push(React.createElement("span", { key: "hh", style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdHighVal, hs.holdHighSign === "-"), fontWeight: 700 } }, (hs.holdHighSign === "+" ? "↓" : hs.holdHighSign === "-" ? "↑" : "") + hs.holdHighVal));
  if (hs.holdWidth != null) {
    nodes.push(React.createElement("span", { key: "a1", style: { color: "#ccc", margin: "0 1px" } }, "→"));
    nodes.push(React.createElement("span", { key: "hw", style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdWidth, hs.holdWidthSign === "-"), fontWeight: 700 } }, (hs.holdWidthSign === "-" ? "↑" : hs.holdWidthSign === "+" ? "↓" : "↕") + hs.holdWidth));
  }
  if (alpha != null && hs.holdWidth != null) {
    var _hcf = hs.holdWidthSign === "-" ? Number(hs.holdWidth) : hs.holdWidthSign === "+" ? -Number(hs.holdWidth) : 0;
    var _ewH = alpha - _hcf, _ewHAbs = Math.abs(_ewH);
    nodes.push(React.createElement("span", { key: "a2", style: { color: "#ccc", margin: "0 1px" } }, "/"));
    nodes.push(_ewH === 0 ? React.createElement("span", { key: "aw", style: { color: "#888" } }, _elAW() + "0") : React.createElement("span", { key: "aw", style: { fontVariantNumeric: "tabular-nums", color: _vcol(_ewHAbs, _ewH < 0), fontWeight: 700 } }, _elAW() + (_ewH > 0 ? "↓" : "↑") + _ewHAbs));
  }
  if (!nodes.length) return null;
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "nowrap", opacity: 0.6, fontSize: 9 } },
    React.createElement("span", { key: "op", style: { color: "#888" } }, "（"), nodes, React.createElement("span", { key: "cp", style: { color: "#888" } }, "）"));
}
// 撤退額ノード「ランク 金額 [損]」（損益列）。呼び出し元は「ラインに触れて撤退した足」の額を渡す。
// 2026-07-29 終値撤退方式へ追従: 以前は無条件に「損」を付けていたが、触れた足の終値で撤退するため
//   額がプラスになることがあり「+900円 損」という矛盾表示になっていた。負のときだけ「損」を付ける。
function _elHoldStopAmtNode(amount, key) {
  return React.createElement("span", { key: key || "sa", style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontWeight: 700 } },
    _elHoldGradeBadge(_profitGradeFromPnl(amount, 1)),
    React.createElement("span", { key: "y", style: { color: amount > 0 ? "#C0392B" : amount < 0 ? "#1E8449" : "#888" } }, amount.toLocaleString() + "円"),
    amount < 0 ? React.createElement("span", { key: "x", style: { color: "#333", fontWeight: 800, marginLeft: 3 } }, "損") : null);
}
// ラインに触れて撤退した足のインラインセル表示「損切|撤退 （高値→確定値/α値比） / ランク 額 [損]」。
// amount=撤退足の損益。hs/alphaを渡すと明細を薄く（）で表示（無ければ「（ー）」）。
// 2026-07-29 終値撤退方式へ追従: 以前は接触しただけで無条件に「損切」と表示していたため、
//   損切り件数（_elIsStopFinal＝触れて且つ損）には入らない記録が行だけ損切りに見えていた。
//   額が負なら「損切」、利益/同値で降りたなら「撤退」に出し分ける。
function _elHoldStopDoneNode(amount, key, hs, alpha) {
  var _detail = (hs && alpha != null) ? _elHoldStopDetail(hs, alpha) : null;
  return React.createElement("span", { key: key || "sd", style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", fontSize: 11 } },
    React.createElement("span", { key: "lbl", title: amount < 0 ? "損切りラインに触れ、その足の終値で撤退＝損だったので損切り" : "損切りラインに触れて撤退したが、その足の終値は損ではないので損切りではない", style: { color: "#888", fontWeight: 700, marginRight: 2 } }, amount < 0 ? "損切" : "撤退"),
    _detail != null ? _detail : React.createElement("span", { key: "dash", style: { color: "#888", opacity: 0.6 } }, "（ー）"),
    React.createElement("span", { key: "sep", style: { color: "#ccc", margin: "0 2px" } }, "/"),
    _elHoldStopAmtNode(amount, "a"));
}
// 統合Hセル: 「H高値 → H確定値 / α値比H値幅 / 勝敗・結果損益」を1つのインライン要素で返す。
// isH2=true なら hold2* を使う（高値/確定値/α値比/損益はH2、EP損益・結果はエントリー共通）。
function _elHoldFlow(s, alpha, cutLine, isH2, noWrap) {
  if (_epIsXSkip(s, alpha)) s = _epAsTraded(s, alpha);  // ×見送り→取引していた場合の値を参考表示（Q—にしない）
  var hs = _epHoldView(s, alpha, isH2);
  var _h2missFlow = isH2 && _elH2Miss(s, alpha);  // 想定もH1もE基準未達 → 損益をQ ー円に固定（高値/確定値/α値比は通常表示）。
  // 損切り済み（H2: 想定orH1で損切り／H1: EP損益の時点で損切り）は明細を出さず「ー（ランク 損切額）※損切り済」のみ。
  if (alpha != null) {
    var _psFlow = _elPlanIsStop(s, alpha, cutLine);
    if (isH2 ? _elHoldIsStop(s, alpha, cutLine) : _psFlow) {
      var _samtFlow = _psFlow ? _elDynPlanned(s, alpha, cutLine) : _elDynHold(s, alpha, cutLine);
      if (_samtFlow != null) return _elHoldStopDoneNode(_samtFlow, null, hs, alpha);
    }
  }
  var _sep = function(ch) { return React.createElement("span", { key: "s" + ch + Math.round(alpha == null ? 0 : 0), style: { color: "#ccc", margin: "0 2px" } }, ch); };
  var nodes = [];
  if (hs.holdHighVal != null) {
    nodes.push(React.createElement("span", { key: "hh", style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdHighVal, hs.holdHighSign === "-"), fontWeight: 700 } },
      (hs.holdHighSign === "+" ? "↓" : hs.holdHighSign === "-" ? "↑" : "") + hs.holdHighVal));
  }
  if (hs.holdWidth != null) {
    nodes.push(React.createElement("span", { key: "a1", style: { color: "#ccc", margin: "0 2px" } }, "→"));
    nodes.push(React.createElement("span", { key: "hw", style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdWidth, hs.holdWidthSign === "-"), fontWeight: 700 } },
      (hs.holdWidthSign === "-" ? "↑" : hs.holdWidthSign === "+" ? "↓" : "↕") + hs.holdWidth));
  }
  if (alpha != null && hs.holdWidth != null) {
    var _hcf = hs.holdWidthSign === "-" ? Number(hs.holdWidth) : hs.holdWidthSign === "+" ? -Number(hs.holdWidth) : 0;
    var _ewH = alpha - _hcf;
    var _ewHAbs = Math.abs(_ewH);
    nodes.push(React.createElement("span", { key: "a2", style: { color: "#ccc", margin: "0 2px" } }, "/"));
    nodes.push(_ewH === 0
      ? React.createElement("span", { key: "aw", style: { color: "#888" } }, _elAW() + "0")
      : React.createElement("span", { key: "aw", style: { fontVariantNumeric: "tabular-nums", color: _vcol(_ewHAbs, _ewH < 0), fontWeight: 700 } }, _elAW() + (_ewH > 0 ? "↓" : "↑") + _ewHAbs));
  }
  var holdPnl = _h2missFlow ? null : ((alpha != null) ? (isH2 ? _elDynHold2(s, alpha, cutLine) : _elDynHold(hs, alpha, cutLine)) : _elSignedVal(hs.holdPnl, hs.holdPnlSign));
  var planPnl = (alpha != null) ? _elDynPlanned(s, alpha, cutLine) : _elSignedVal(s.plannedPnl, s.plannedPnlSign);
  var planStop = (alpha != null) && _elPlanIsStop(s, alpha, cutLine);
  var res = _h2missFlow ? "miss" : ((alpha != null) ? _elDynResult(s, alpha, cutLine) : s.result);
  if (holdPnl != null) {
    var hp = holdPnl;
    // H2の損益変化はH1の結果損益との比較。H1は従来どおりEP損益との比較。
    var pp = isH2 ? ((alpha != null) ? _elDynHold(s, alpha, cutLine) : _elSignedVal(s.holdPnl, s.holdPnlSign)) : planPnl;
    var dynHP = (function() {
      if (hp == null) return hs.holdProfit;
      if (!isH2 && (res === "miss" || res === "draw")) return hp > 0 ? "yes" : hp < 0 ? "no" : "none";
      if (pp == null) return isH2 ? (hp > 0 ? "yes" : hp < 0 ? "no" : "none") : hs.holdProfit;
      if (hp === 0) return pp < 0 ? "yes" : pp > 0 ? "mid" : "none";
      if (pp > 0 && hp > 0) return hp > pp ? "yes" : hp < pp ? "mid" : "none";
      if (pp < 0 && hp < 0) return "no";
      if (pp > 0 && hp < 0) return "no";
      if (pp < 0 && hp > 0) return "yes";
      return hs.holdProfit;
    })();
    var symMap = { yes: ["○", "#1E8449"], mid: ["△", "#B45309"], none: ["ー", "#888"], no: ["×", "#C0392B"] };
    var sym = symMap[dynHP];
    // 損切り時の左側＝結果損益。H1は想定損切りのみ想定額。H2は損切り(想定orH1自身)ならH1の結果損益(想定損切り=想定額/H1損切り=_elDynHold)、括弧内はH2のNoStop値(holdPnl)。
    var _stopLeft = isH2
      ? ((alpha != null && _elHoldIsStop(s, alpha, cutLine)) ? (planStop ? planPnl : _elDynHold(s, alpha, cutLine)) : null)
      : (planStop ? planPnl : null);
    nodes.push(React.createElement("span", { key: "a3", style: { color: "#ccc", margin: "0 2px" } }, "/"));
    nodes.push((_stopLeft != null && holdPnl != null)
      ? _elHoldStopPnlNode(_stopLeft, holdPnl, "hp")
      : React.createElement("span", { key: "hp", style: { display: "inline-flex", alignItems: "center", fontVariantNumeric: "tabular-nums", fontWeight: 700, whiteSpace: "nowrap" } },
        _elHoldGradeBadge(_profitGradeFromPnl(holdPnl, 1)),
        React.createElement("span", { key: "yen", style: { color: holdPnl > 0 ? "#C0392B" : holdPnl < 0 ? "#1E8449" : "#888" } }, holdPnl.toLocaleString() + "円"),
        sym ? React.createElement("span", { key: "sym", style: { color: sym[1], marginLeft: 2, fontWeight: 800 } }, sym[0]) : null
      ));
  } else if (res === "miss") {
    if (nodes.length) nodes.push(React.createElement("span", { key: "a3", style: { color: "#ccc", margin: "0 2px" } }, "/"));
    nodes.push(React.createElement("span", { key: "hp" }, _qZeroCell()));
  }
  if (nodes.length === 0) return React.createElement("span", { style: { color: "#ddd" } }, "—");
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: noWrap ? "nowrap" : "wrap", justifyContent: "center", fontSize: 11, lineHeight: 1.5, whiteSpace: noWrap ? "nowrap" : "normal" } }, nodes);
}
// H2期待度セル【2026-06-16】: ○→記号＋統合表示（本算入）、△/損切り済→「△（統合表示）」（）でくくる（文字は薄くしない）、×・H1撤退/未設定→（）＋薄く（除外）、未選択→空欄
function _elHold2Cell(s, alpha, cutLine) {
  if (_epIsXSkip(s, alpha)) s = _epAsTraded(s, alpha);  // ×見送り→取引していた場合の値を参考表示（Q—にしない）
  if (_elH2Miss(s, alpha)) {
    // 想定もH1もE基準未達 → H2期待度は「ー」表示・損益はQ ー円（_elHoldFlowが_elH2Miss時に固定）。高値/確定値/α値比はH1と同形式。
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "nowrap", fontSize: 11, whiteSpace: "nowrap" } },
      React.createElement("span", { key: "sym", title: "H１までE基準未達", style: { color: "#888", fontWeight: 800, marginRight: 3 } }, "ー"),
      _elHoldFlow(s, alpha, cutLine, true, true));
  }
  // 想定orH1で損切り済み → 期待度・明細を出さず「ー（ランク 損切額）※損切り済」のみ。
  if (alpha != null && _elHoldIsStop(s, alpha, cutLine)) {
    var _samtCell = _elPlanIsStop(s, alpha, cutLine) ? _elDynPlanned(s, alpha, cutLine) : _elDynHold(s, alpha, cutLine);
    if (_samtCell != null) return _elHoldStopDoneNode(_samtCell, null, _epHoldView(s, alpha, true), alpha);
  }
  var exp = _elH2ExpAt(s, alpha);   // 次足期待度（採用αでは=s.hold2Exp）2026-07-06e
  if (!exp) return React.createElement("span", { style: { color: "#ddd" } }, "—");
  // 【2026-06-16 参考役は△へ移管】H1期待度(holdExp)が×/損切り済/未設定（=H1撤退）→H2は最薄（非算入）。
  var _hx1c = _elH1ExpAt(s, alpha); var _h1Exited = (_hx1c === "×" || _hx1c === "損切り済" || !_hx1c);   // 2026-07-06e
  if (exp === "×" || _h1Exited) {
    // ×・H1撤退・未設定: （）でくくり、文字も薄く（これまで通り＝本合計にも（）参考にも算入しない・除外）。
    if (!_elHas2Data(s, alpha)) return React.createElement("span", { style: { color: "#bbb" } }, exp);
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "nowrap", color: "#aaa", fontSize: 11, whiteSpace: "nowrap", opacity: 0.75 } },
      React.createElement("span", { key: "d", style: { marginRight: 1 } }, exp + "（"),
      _elHoldFlow(s, alpha, cutLine, true, true),
      React.createElement("span", { key: "e" }, "）"));
  }
  if (exp === "△" || exp === "損切り済") {
    // △/損切り済: （）でくくる（参考＝集計の（）内に対応）が、文字の薄さは○と同じ（薄くしない）。
    if (!_elHas2Data(s, alpha)) return React.createElement("span", { style: { color: "#bbb" } }, exp);
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "nowrap", fontSize: 11, whiteSpace: "nowrap" } },
      React.createElement("span", { key: "sym", style: { color: "#B45309", marginRight: 1, fontWeight: 800 } }, exp),
      React.createElement("span", { key: "op", style: { color: "#6B3A0F", fontWeight: 900 } }, "（"),
      _elHoldFlow(s, alpha, cutLine, true, true),
      React.createElement("span", { key: "cp", style: { color: "#6B3A0F", fontWeight: 900 } }, "）"));
  }
  // ○: 通常表示（本合計（）外算入）。
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "nowrap", fontSize: 11, whiteSpace: "nowrap" } },
    React.createElement("span", { key: "sym", style: { color: "#1E8449", fontWeight: 800, marginRight: 3 } }, exp),
    _elHoldFlow(s, alpha, cutLine, true, true));
}
// H1とH2期待度を1セル内に横並び表示（表のH列を1列に統合するため）。H2期待度が未選択ならH1のみ。
function _elHoldBoth(s, alpha, cutLine) {
  var h1 = _elHoldFlow(s, alpha, cutLine, false);
  if (!_elH2ExpAt(s, alpha)) return h1;   // 2026-07-06e
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 2, justifyContent: "center" } },
    React.createElement("span", { key: "h1", style: { display: "inline-flex", alignItems: "center" } }, React.createElement("span", { style: { fontSize: 8, color: "#bbb", fontWeight: 700, marginRight: 2 } }, "①"), h1),
    React.createElement("span", { key: "sep", style: { color: "#ddd", margin: "0 3px" } }, "｜"),
    React.createElement("span", { key: "h2", style: { display: "inline-flex", alignItems: "center" } }, React.createElement("span", { style: { fontSize: 8, color: "#bbb", fontWeight: 700, marginRight: 2 } }, "②"), _elHold2Cell(s, alpha, cutLine))
  );
}
// 集計表のH損益セル用: ①H1合計 ｜ ②H2合計 を1セルに横並び表示。sumH1/sumH2 は数値(円・nullなら—)。
// 参考表示（（）内）: 期待度△（本合計（）外＝○のみから除外）の記録も含めた○△合計を「（Ⓐ +9,900円）」で返す（= 本合計mainSum ＋ △参考refSum）。×は一切算入しない。参考が無ければnull。
function _elHold2RefSuffix(mainSum, refSum, refCnt, days) {
  if (refCnt == null || refCnt <= 0 || refSum == null) return null;
  var _incl = (mainSum || 0) + refSum;
  var _gv = (days && days > 0) ? Math.round(_incl / days) : _incl;   // days指定＝複数日合計は1日平均でグレード判定（表示は合計）2026-07-23
  return React.createElement("span", { key: "h2ref", style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", color: "#9CA3AF", fontWeight: 600, marginLeft: 2 } },
    "（",
    _elHoldGradeBadge(_profitGradeFromPnl(_gv, 1)),
    React.createElement("span", { style: { color: _elPnlColor(_incl) } }, _elPnlFmt(_incl)),
    "）");
}
// H1合計（結果損益）用の1記録あたりの寄与。【合計損益システム 2026-06-16改】（）外＝○のみ／（）内＝○△／×は一切算入しない:
//  ・EP×（×見送り）→ 完全に算入無し（参考にも入れない）。
//  ・H1期待度× → 本合計（（）外）も（）内もEP損益（想定額）へフォールバック・参考(ref)無し（「EP損益のみ算入」）。
//  ・H1期待度△ → 本合計（（）外）はEP損益（想定額）・H1まで保有した場合との差を参考(ref=（）内)へ＝（）内は○△（=H1損益）を表す。※旧×の挙動を△が継承。
//  ・H1期待度 損切り済 → 従来どおり想定額main＋参考ref（損切りの件は従来どおり）。
//  ・H1期待度 未設定 → ×と同じ扱い（想定額main・参考無し）。○ → H1結果(想定額キャップ後)をmain。
function _elHold1TotParts(s, alpha, cutLine) {
  if (!s) return { main: null, ref: null };
  if (_epIsXSkip(s, alpha)) return { main: null, ref: null };  // EP×（×見送り）→ 完全に算入無し
  var hres = (alpha != null) ? _elDynHold(s, alpha, cutLine) : _elSignedVal(s.holdPnl, s.holdPnlSign);
  if (alpha != null && _elPlanIsStop(s, alpha, cutLine)) {
    var pv0 = _elDynPlanned(s, alpha, cutLine);
    if (pv0 != null) hres = pv0;
  }
  if (hres == null) return { main: null, ref: null };
  // 【2026-07-06 次足期待度に統一】H1(EPの次の足)を保有するかは「EP足の引けの次足期待度」＝_epNextExpAt(s, epIdx)。採用α（EP不動）では=s.holdExpで完全に不変。シミュでEPが動いた時も“その足の引けに実際に下した判断”（待ち足なら到達期待）が使われる＝off-by-one解消（旧2026-07-03v/07-06○補完を置換）。v2以外/α無しはs.holdExp。
  var _r1 = (_epIsV2(s) && alpha != null) ? _epResolve(s, alpha) : null;
  var _hExp = (_r1 && _r1.epIdx >= 0) ? _epNextExpAt(s, _r1.epIdx) : s.holdExp;
  // EP△（_epIsTriEntry＝△確信度エントリー）→ EP自体が（）外0・参考なので、H1も（）外0（main:null）。
  // H1=○/△/損切り済は保有額を（）内（参考）へ。H1=×/未設定は完全除外（参考にも入れない＝1段下0を継承）。
  if (_epIsTriEntry(s, alpha)) return { main: null, ref: (_hExp && _hExp !== "×") ? hres : null };
  if (_hExp !== "○") {  // ○以外（×/△/損切り済/未設定）は想定額（EP損益）へフォールバック。未設定=×扱い
    var plan = (alpha != null) ? _elDynPlanned(s, alpha, cutLine) : _elSignedVal(s.plannedPnl, s.plannedPnlSign);
    if (plan == null) return { main: hres, ref: null };
    // 参考=「H1まで保有した場合」との差（想定損切り時キャップ後hresと一致）。△/損切り済のみ参考(（）内)へ。×/未設定は参考無し。
    var _withRef1 = (_hExp === "△" || _hExp === "損切り済");
    return { main: plan, ref: (_withRef1 && (hres - plan) !== 0) ? (hres - plan) : null };
  }
  return { main: hres, ref: null };  // ○
}
// H2合計のカスケード基準「1段下（H1まで保有）で手仕舞いした損益」。
//  H1期待度×/損切り済/未設定（=H1撤退） → EP損益(想定額)、○/△（=H1保有） → H1損益(想定損切りキャップ後)。
//  ※H1=△でも実際にはH1まで保有しているのでH1損益を返す（（）外のH1列フォールバックとは別物）。未設定=×扱い。
function _elH1HeldBase(s, alpha, cutLine) {
  if (!s) return null;
  var hres = (alpha != null) ? _elDynHold(s, alpha, cutLine) : _elSignedVal(s.holdPnl, s.holdPnlSign);
  if (alpha != null && _elPlanIsStop(s, alpha, cutLine)) {
    var pv0 = _elDynPlanned(s, alpha, cutLine);
    if (pv0 != null) hres = pv0;
  }
  // H1保有の判断＝EP足の引けの次足期待度 _epNextExpAt(s, epIdx) 2026-07-06（採用αでは=s.holdExpで不変）。
  var _rB = (_epIsV2(s) && alpha != null) ? _epResolve(s, alpha) : null;
  var _hExpB = (_rB && _rB.epIdx >= 0) ? _epNextExpAt(s, _rB.epIdx) : s.holdExp;
  if (_hExpB === "×" || _hExpB === "損切り済" || !_hExpB) {
    var plan = (alpha != null) ? _elDynPlanned(s, alpha, cutLine) : _elSignedVal(s.plannedPnl, s.plannedPnlSign);
    if (plan != null) return plan;
  }
  return hres;
}
// H2合計（結果損益）用の1記録あたりの寄与（raw値・1000株換算）。【合計損益システム 2026-06-16改】（）外＝○のみ／（）内＝○△／×は一切算入しない:
//  ・EP×（×見送り）→ 完全に算入無し。
//  ・H1期待度×/損切り済/未設定（H1で撤退＝H2まで保有しない）→ 本合計は1段下(_elH1HeldBase=EP損益)。×/未設定は参考も無し（損切り済は従来どおり参考）。
//  ・H2期待度×/未設定 → 本合計はH1損益(1段下)へフォールバック・参考も無し（未設定=×扱い・「H1損益を算入」）。
//  ・H2期待度△ → 本合計（（）外）は1段下=H1合計のmain（H1△ならEP想定額）・H2まで保有した場合との差を参考(（）内)へ＝（）内は○△(=H2損益)。※旧×の挙動を△が継承。
//  ・H2期待度 損切り済 → 従来どおり1段下main＋参考。
//  ・想定orH1が損切り（H2＝○）→ 損切り額のみmain。
//  ・H2期待度○ 非損切り → 「EP正常＋H1○」の完全○チェーンのみ_elDynHold2をmain（（）なし）。H1=△ or EP△（_epIsTriEntry）でチェーンが切れる時は（）内計算＝（）外は1段下(H1のmain)・（）内はH2まで保有。
function _elHold2TotPartsFixed(s, alpha, cutLine) {
  if (!s) return { main: null, ref: null };
  if (_epIsXSkip(s, alpha)) return { main: null, ref: null };  // EP×（×見送り）→ 完全に算入無し
  if (_elH2Miss(s, alpha)) return { main: null, ref: null };
  // 【2026-07-06 次足期待度に統一】H1保有=EP足の引けの判断 _epNextExpAt(s, epIdx)／H2保有=H1足の引けの判断 _epNextExpAt(s, epIdx+1)（採用αでは=s.holdExp/s.hold2Expで完全に不変）。v2以外/α無しは生の記録値。
  var _r2 = (_epIsV2(s) && alpha != null) ? _epResolve(s, alpha) : null;
  var _h1e = (_r2 && _r2.epIdx >= 0) ? _epNextExpAt(s, _r2.epIdx) : s.holdExp;
  var _h2e = (_r2 && _r2.epIdx >= 0) ? _epNextExpAt(s, _r2.epIdx + 1) : s.hold2Exp;
  // hv = H2まで保有した場合の損益（参考/自分の結果用）。損切りなら強制手仕舞い=損切り額、それ以外はH2損益。
  var hv = (alpha != null && _elHoldIsStop(s, alpha, cutLine))
    ? (_elPlanIsStop(s, alpha, cutLine) ? _elDynPlanned(s, alpha, cutLine) : _elDynHold(s, alpha, cutLine))
    : ((alpha != null) ? _elDynHold2(s, alpha, cutLine) : _elSignedVal(s.hold2Pnl, s.hold2PnlSign));
  var _base = _elHold1TotParts(s, alpha, cutLine).main;  // 1段下＝H1合計の（）外main（H1×/△/未設定→EP想定額・H1○→H1損益）。H2の（）外をH1のmainと一致させ、H1=△ならH2もEP基準へカスケード。
  // H1期待度×/損切り済/未設定（=H1撤退＝H2まで保有しない）→ 本合計は1段下(_base)。×/未設定は参考も無し。
  if (_h1e === "×" || _h1e === "損切り済" || !_h1e) {
    var _withRefA = (_h1e === "損切り済");  // 損切り済のみ参考。×/未設定は参考無し
    if (_base == null) return { main: null, ref: _withRefA ? hv : null };
    return { main: _base, ref: (_withRefA && hv != null && (hv - _base) !== 0) ? (hv - _base) : null };
  }
  // ここでH1は保有済(○/△)。
  // 【損切り＝×統一 2026-06-17 project_scalping_total_pnl_system】H2がH1足で損切り(_elHoldIsStop)＝×と同一視。
  //  H2期待度×/未設定も同じく、自分の損益を出さずH1の合計(_elHold1TotParts)を丸ごと引き継ぐ（例: H1=△なら200(-1100)）。
  if ((alpha != null && _elHoldIsStop(s, alpha, cutLine)) || _h2e === "×" || _h2e === "損切り済" || !_h2e) {
    return _elHold1TotParts(s, alpha, cutLine);
  }
  // H2期待度△（H2まで実保有・非損切り）→ 自分の△寄与。（）外=1段下(H1合計のmain・H1△ならEP想定額)・（）内=H2まで保有との差。
  if (_h2e === "△") {
    if (_base == null) return { main: null, ref: hv };
    return { main: _base, ref: (hv != null && (hv - _base) !== 0) ? (hv - _base) : null };
  }
  // H2期待度○（非損切り）。
  if (!_elHas2Data(s, alpha)) return { main: null, ref: null };
  // 「EP正常エントリー＋H1○」の完全な○チェーンのみH2損益を（）外main。
  // H1=△ または EPが△（_epIsTriEntry＝△確信度エントリー）でチェーンが切れていれば、H2○でも（）内計算＝
  //   （）外は1段下(_base＝H1合計のmain・H1△ならEP想定額)・（）内はH2まで保有(hv)。
  if (_h1e === "○" && !_epIsTriEntry(s, alpha)) return { main: hv, ref: null };
  if (_base == null) return { main: null, ref: hv };
  return { main: _base, ref: (hv != null && (hv - _base) !== 0) ? (hv - _base) : null };
}
// 【想定損益＝手じまいまで】2026-07-25: 表・合計・分析すべての「想定損益」正本。旧 _elHold2TotParts（EP→H1→H2の2段固定）を
// _elHold2TotPartsFixed に退避し、その上に3段目以降を積む。**depth<=2で終わる記録（EPがOS3・OS4/OS5未入力・×/損切りで手じまい済み）は
// _elHold2TotPartsFixed をそのまま返す＝従来と完全に同一**。呼び出し側41箇所は名前が変わるだけで配線は不変。
// 1段ぶんの規約は _elHold2TotPartsFixed（H1→H2）と同型:
//   保有判断が ×/損切り済/未設定 → 1段下をそのまま（手じまい済み）／その足で損切り → **その足の終値で確定してそこで打ち切り**（2026-08-02n・旧＝1段下をそのまま＝×と同一視）
//   △ → （）外=1段下・（）内=そこまで保有した差／○ → 完全○チェーンなら（）外を自分の損益に更新・チェーンが切れていれば（）内へ
// エントリー確度B 2026-11-20: ①（確定待ちを外した損益）と②（確定待ちの損益・入らなければ0円）を割合で混ぜる。①が入らない記録（×見送り・未達）は②のまま。
function _elHoldFinalParts(s, alpha, cutLine) {
  if (s && s._bOrig) s = s._bOrig;   // 表示用の仮の記録（_elBView）は元の記録で計算 2026-11-20z4
  var _sd = !_EL_BMIX_IN ? _elSplitDef(s, alpha) : null;   // 確度B・D（分割）2026-11-22 一般化
  if (_sd) {
    var _w = _sd.w;
    var _c = _elHoldFinalParts0(_sd.sC, _sd.aC, cutLine), _b = _elHoldFinalParts0(_sd.sA, _sd.aA, cutLine);
    if (!_b || _b.main == null) return _c;
    var _cm = (_c && _c.main != null) ? _c.main : 0, _br = _b.ref, _cr = _c ? _c.ref : null;
    var _rf = (_br == null && _cr == null) ? null : Math.round(_w * (_br || 0) + (1 - _w) * (_cr || 0));
    return { main: Math.round(_w * _b.main + (1 - _w) * _cm), ref: _rf ? _rf : null };
  }
  return _elHoldFinalParts0(s, alpha, cutLine);
}
function _elHoldFinalParts0(s, alpha, cutLine) {
  s = _epCeView(s, alpha);   // 確定待ちエントリー＝約定値基準の仮の記録（通常の記録はそのまま）
  var parts = _elHold2TotPartsFixed(s, alpha, cutLine);
  if (!s || !_epIsV2(s) || alpha == null) return parts;
  var maxD = _elHoldMaxDepth(s, alpha);
  if (maxD < 3) return parts;                                  // EPがOS3等＝伸ばす余地なし（従来と同一）
  var r = _epResolve(s, alpha);
  if (!r || r.judge !== "ok" || r.epIdx < 0) return parts;      // ×見送り/E未達は従来どおり
  if (_epIsXSkip(s, alpha) || _elH2Miss(s, alpha)) return parts;
  var cut = cutLine != null ? cutLine : 15;
  if (_elHoldIsStopAt(s, alpha, cut, 2)) return parts;          // H2までに損切り＝そこで手じまい済み
  var _e1 = _epNextExpAt(s, r.epIdx), _e2 = _epNextExpAt(s, r.epIdx + 1);
  if (_e1 !== "○" && _e1 !== "△") return parts;               // H1で撤退済み
  if (_e2 !== "○" && _e2 !== "△") return parts;               // H2で撤退済み
  var chain = !_epIsTriEntry(s, alpha) && _e1 === "○" && _e2 === "○";   // 完全○チェーン（_elHold2TotPartsFixedの（）なし条件と同じ）
  for (var d = 3; d <= maxD; d++) {
    var lg = r.legs[r.epIdx + d];
    if (!lg || (lg.h == null && lg.c == null)) break;           // 足が無い＝これ以上伸ばせない
    var exp = _epNextExpAt(s, r.epIdx + d - 1);                 // この足を保有するか（前の足の引けの判断）
    if (exp !== "○" && exp !== "△") break;                    // ×/損切り済/未設定＝ここで手じまい（1段下をそのまま）
    // 【2026-08-02n 終値撤退方式へ追従（ユーザー決定）】旧＝`if (この足で損切り) break;`＝×と同一視して**1段下（前の足）の値のまま確定**していた。
    //   しかし損切り判定(_elIsStopFinal→_elRideVals.stoppedLoss)も決済サマリー(_elRideVals.exitC)も2026-07-27に「その足の終値で撤退」へ移行済みで、
    //   ここだけ旧規約が残っていたため、3段目以降で損切りに当たった記録が「損切（H3）と表示され損切り件数にも計上されるのに、
    //   想定損益は前の足の値（実測例では+400円の利益）」という食い違いになり、負け平均から抜けて勝ち平均に入っていた。
    //   → この足も保有した扱いで _elDynHoldAt(d)（＝その足の終値ベース）を採り、そのうえでループを抜ける。
    //   main/refの振り分けは非損切りの足と同一規約（完全○チェーンなら（）外main・△でチェーンが切れていれば（）内ref）＝d<=2側(_elHold2TotPartsFixed)の作法に一致。
    var _stopHere = (lg.h != null && (lg.h - alpha) >= cut && !_elStopHold(s, r.epIdx + d));    // この足で損切りライン到達＝ここが手じまい足（期待度○で持ち続ける新規記録は除く）
    var hv = _elDynHoldAt(s, alpha, cut, d);
    if (hv == null) break;
    if (exp === "○" && chain) { parts = { main: hv, ref: null }; }
    else {
      chain = false;
      parts = (parts.main == null) ? { main: null, ref: hv }
        : { main: parts.main, ref: ((hv - parts.main) !== 0) ? (hv - parts.main) : null };
    }
    if (_stopHere) break;
  }
  return parts;
}

// ===== エントリー確度B の段ごとの列も割合で混ぜる 2026-11-20m（ユーザー決定「列も割合で混ぜる」）=====
//   想定損益（_elHoldFinalParts）だけでなく、EP損益(_elDynPlanned)・H1(_elDynHold/_elHold1TotParts/_elH1HeldBase)・H2(_elDynHold2)・3段目以降(_elDynHoldAt)も
//   w×①（確定待ちを外した記録）＋(1−w)×②（確定待ちの記録・入らなければ0円）。①が成立しない（×見送り・未達）ときは②のまま（想定損益と同じ規約）。
//   混ぜる計算の内側（と _elHoldFinalParts0＝混ぜる前の正本）では入れ子で混ぜない（_EL_BMIX_IN）。
// 2026-11-20z4 段は①のEPの足を起点に足ごとにそろえる（ユーザー指示「OS1＝①3000・②ー、OS2＝①8000・②8000」）：
//   段n（0＝EP・1＝H1…）の値＝w×①の段n＋(1−w)×②の段(n−Δ)（Δ＝②のEP足−①のEP足・②がまだ入っていない段は0＝表示は「—」）。
//   _elBView(s)＝表示用の仮の記録（①の並び＝ceOn を外す・_bOrig に元の記録）。これを渡すと EP の位置・H1/H2 は①の足、金額は上の混ぜ方。
var _EL_BMIX_IN = 0;
function _elBReal(s) { return (s && s._bOrig) ? s._bOrig : s; }
// 2026-11-22 分割の定義を一本化（確度B・D）：_elSplitDef(実の記録, α) → { kd, w(①の割合), sA/aA(①の記録とα), sC/aC(②の記録とα) } か null。
//   B：①＝確定待ちを外した記録・α／②＝元の記録（確定待ちor直上VAP）・α。
//   D：①＝元の記録（確定待ちor直上VAP＝Cと同じ）・α／②＝確定待ちを外し、②の値（_epCe2Rel）を指値にした記録（_epFrom＝①のEP足から・①を持っている間だけ待つ＝_epResolve）。
//   同じ記録・同じαなら同じオブジェクトを返す（下流の WeakMap キャッシュを効かせる）。
var _EL_SPLIT_CACHE = (typeof WeakMap !== "undefined") ? new WeakMap() : null;
function _elSplitDef(s, alpha) {
  if (!s || s._ceV || s._bOrig || s._splitPart || alpha == null || s.ceOn !== true || !_kdSplit(s.kakudo) || !_epIsV2(s)) return null;
  var A = Number(alpha); if (isNaN(A)) return null;
  var key = (_EP_EQ_LOOSE ? "L" : "") + A;
  var m = _EL_SPLIT_CACHE ? _EL_SPLIT_CACHE.get(s) : null;
  if (m && Object.prototype.hasOwnProperty.call(m, key)) return m[key];
  var d = null, w = _bRatioOf(s) / 100;
  if (_kdBLike(s.kakudo)) d = { kd: s.kakudo, w: w, sA: Object.assign({}, s, { ceOn: undefined }), aA: A, sC: s, aC: A };   // B の②は元の記録のまま（従来どおり・呼び出し側が _EL_BMIX_IN の中で使う）
  else {
    // 2026-11-22b ②＝①の約定値（r1.px）＋〇円（ce2Off）。①が入った瞬間から指値：①が直上VAP／α値で入った足はその足から、終値で入ったときは次の足から。①を持っている間だけ（_epHold0）。
    var off = _ce2OffOf(s), r1 = _epResolve(s, A), ok1 = !!(r1 && r1.epIdx >= 0 && r1.judge === "ok"), a2 = null, from = 99;
    var top2 = _ce2IsTop(s) && !_snCloseEp(s), le1 = false;   // 確定浮き足残りは①＋〇円だけ 2026-11-25
    if (off == null && _snCloseEp(s)) off = _ce2OffDef(null);
    if (top2) {   // 2026-11-24 直上VAP②（株価指定・VAP補正あり）。①と同じく①が入った瞬間から（終値で入ったら次の足から）。①の約定値以下なら②は入らない（ユーザー選択）
      off = null; a2 = _epCe2Rel(s);
      if (ok1 && a2 != null) { if (a2 <= Number(r1.px)) le1 = true; else from = (r1.ce && !r1.top && !r1.nx) ? r1.epIdx + 1 : r1.epIdx; }
    }
    else if (off != null) { if (ok1) { a2 = Math.round((Number(r1.px) + off) * 100) / 100; from = (r1.ce && !r1.top && !r1.nx) ? r1.epIdx + 1 : r1.epIdx; } else a2 = Math.round((A + off) * 100) / 100; }
    if (a2 != null) d = { kd: "D", w: w, sA: Object.assign({}, s, { _splitPart: 1 }), aA: A, sC: Object.assign({}, s, { ceOn: undefined, _epFrom: from, _epHold0: ok1 ? r1.epIdx : null, _splitPart: 2, _eqOwn2: A === _epOwnAlpha(s) }), aC: a2, off: off, top2: top2, le1: le1 };   // _splitPart＝分けた片方（もう混ぜない）
  }
  if (_EL_SPLIT_CACHE) { if (!m) { m = {}; _EL_SPLIT_CACHE.set(s, m); } m[key] = d; }
  return d;
}
function _elBMixOn(s, alpha) { var r = _elBReal(s); return !_EL_BMIX_IN && !!_elSplitDef(r, alpha); }
var _EL_BVIEW_CACHE = (typeof WeakMap !== "undefined") ? new WeakMap() : null;
function _elBView(s) {
  if (!s || s._bOrig || s._ceV || !_kdBLike(s.kakudo) || s.ceOn !== true) return s;
  var v = _EL_BVIEW_CACHE ? _EL_BVIEW_CACHE.get(s) : null;
  if (!v) { v = Object.assign({}, s, { ceOn: undefined, _bOrig: s }); if (_EL_BVIEW_CACHE) _EL_BVIEW_CACHE.set(s, v); }
  return v;
}
function _elBStageRaw(v, alpha, cutLine, n) { return n === 0 ? _elDynPlanned(v, alpha, cutLine) : _elDynHoldAt(v, alpha, cutLine, n); }
// ②の段m（②のEP足からm本目）が①の段nに当たる。②が入っていない段は null。D＝_elSplitDef の結果
function _elBStageC(D, cutLine, rA, n) {
  var rC = _epResolve(D.sC, D.aC);
  if (!rC || rC.judge !== "ok" || rC.epIdx < 0) return null;
  var m = n - (rC.epIdx - rA.epIdx);
  return m < 0 ? null : _elBStageRaw(D.sC, D.aC, cutLine, m);
}
function _elBMixWrap(fn, kind, stageOf) {
  return function(s, alpha) {
    var args = Array.prototype.slice.call(arguments);
    if (kind === "raw" || !_elBMixOn(s, alpha)) { if (kind !== "raw") return fn.apply(null, args); _EL_BMIX_IN++; try { return fn.apply(null, args); } finally { _EL_BMIX_IN--; } }
    _EL_BMIX_IN++;
    try {
      s = _elBReal(s);
      var D = _elSplitDef(s, alpha), w = D.w, rest = args.slice(2);
      var rA = _epResolve(D.sA, D.aA);
      if (!rA || rA.judge !== "ok") return fn.apply(null, [s].concat(args.slice(1)));
      if (kind === "num" && stageOf) {   // 足ごとにそろえる 2026-11-20z4
        var n = stageOf(args), a0 = fn.apply(null, [D.sA, D.aA].concat(rest));
        if (a0 == null) return fn.apply(null, [s].concat(args.slice(1)));
        var bv = _elBStageC(D, args[2], rA, n);
        return Math.round(w * a0 + (1 - w) * (bv == null ? 0 : bv));
      }
      var c = fn.apply(null, [D.sC, D.aC].concat(rest));
      var b = fn.apply(null, [D.sA, D.aA].concat(rest));
      if (kind === "num") { if (b == null) return c; return Math.round(w * b + (1 - w) * (c == null ? 0 : c)); }
      if (!b || b.main == null) return c;
      var cm = (c && c.main != null) ? c.main : 0, br = b.ref, cr = c ? c.ref : null;
      var rf = (br == null && cr == null) ? null : Math.round(w * (br || 0) + (1 - w) * (cr || 0));
      return { main: Math.round(w * b.main + (1 - w) * cm), ref: rf ? rf : null };
    } finally { _EL_BMIX_IN--; }
  };
}
_elHoldFinalParts0 = _elBMixWrap(_elHoldFinalParts0, "raw");
_elDynPlanned = _elBMixWrap(_elDynPlanned, "num", function() { return 0; });
_elDynHold = _elBMixWrap(_elDynHold, "num", function() { return 1; });
_elDynHold2 = _elBMixWrap(_elDynHold2, "num", function() { return 2; });
_elDynHoldAt = _elBMixWrap(_elDynHoldAt, "num", function(a) { return Math.max(1, Number(a[3]) || 0); });
_elH1HeldBase = _elBMixWrap(_elH1HeldBase, "num");
_elHold1TotParts = _elBMixWrap(_elHold1TotParts, "parts");
// Bの内訳 2026-11-20n（ユーザー指示「分割の場合、〇円＋〇円＝〇円」）: fn(s, alpha, ...) の ①の分（w×①）・②の分（(1−w)×②）・合計。
//   合計は混ぜた値（_elBMixWrap と同じ式）＝②の分は 合計−①の分（端数のずれを出さない）。Bでない・①が成立しない記録は null（従来の1つの値の表示）。
// 段n（①のEP足からn本目）の ①の分・②の分（②がまだ入っていなければ b＝null）・合計。2026-11-20z4
function _elBSplitStage(s, alpha, cutLine, n) {
  if (!_elBMixOn(s, alpha)) return null;
  s = _elBReal(s);
  var D = _elSplitDef(s, alpha), w = D.w, rA, a0, bv;
  _EL_BMIX_IN++;
  try { rA = _epResolve(D.sA, D.aA); if (!rA || rA.judge !== "ok") return null; } finally { _EL_BMIX_IN--; }
  a0 = _elBStageRaw(D.sA, D.aA, cutLine, n);   // 外側の呼び出し＝1000株換算（_elKWrap）が掛かる
  if (a0 == null) return null;
  var rC = _epResolve(D.sC, D.aC);
  if (rC && rC.judge === "ok" && rC.epIdx >= 0) { var m = n - (rC.epIdx - rA.epIdx); if (m >= 0) { _EL_BMIX_IN++; try { bv = _elBStageRaw(D.sC, D.aC, cutLine, m); } finally { _EL_BMIX_IN--; } } }
  if (bv == null) { var a1 = Math.round(w * a0); return { a: a1, b: null, t: a1, w: w, kd: D.kd }; }
  var t = Math.round(w * a0 + (1 - w) * bv), a = Math.round(w * a0);
  return { a: a, b: t - a, t: t, w: w, kd: D.kd };
}
function _elBSplit(fn, s, alpha) {
  if (!_elBMixOn(s, alpha)) return null;
  var rest = Array.prototype.slice.call(arguments, 3);
  s = _elBReal(s);
  _EL_BMIX_IN++;
  try {
    var D = _elSplitDef(s, alpha), w = D.w, rA = _epResolve(D.sA, D.aA);
    if (!rA || rA.judge !== "ok") return null;
    var mv = function(v) { return (v && typeof v === "object") ? v.main : v; };
    var b = mv(fn.apply(null, [D.sA, D.aA].concat(rest))), c = mv(fn.apply(null, [D.sC, D.aC].concat(rest)));
    if (b == null) return null;
    var t = Math.round(w * b + (1 - w) * (c == null ? 0 : c)), a = Math.round(w * b);
    return { a: a, b: t - a, t: t, w: w, kd: D.kd };
  } finally { _EL_BMIX_IN--; }
}
// 内訳の表示。vertical＝表（〇円／＋／〇円／＝〇円）・横＝フォーム（〇円 ＋ 〇円 ＝ 〇円）。合計は太く大きく。
function _elBSumNode(sp, vertical, big, badge, fs) {
  var _f = function(v) { return v == null ? "—" : (v < 0 ? "−" : "") + Math.abs(v).toLocaleString() + "円"; };   // 2026-11-20o 利益に「+」を付けない（①+〇円が紛らわしい・ユーザー指示）
  var _y = function(v, lbl) { return React.createElement("span", { style: { whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } },
    React.createElement("span", { style: { fontSize: "0.8em", color: "#9A3412", fontWeight: 800, marginRight: 1 } }, lbl),
    React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(v) } }, _f(v))); };
  var _op = function(t) { return React.createElement("span", { style: { color: "#9CA3AF", fontWeight: 700 } }, t); };
  var _tot = React.createElement("span", { style: { fontWeight: 900, fontSize: big ? "1.35em" : (vertical === "hissan" ? "1em" : "1.2em"), color: _elPnlColor(sp.t), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } }, _f(sp.t));
  var _tt = sp.kd === "D" ? "エントリー確度D（割合 " + _bRatioLbl(Math.round(sp.w * 100)) + "）：①確定待ちor直上VAPの分＋②EP①＋〇円の分＝合計"
    : "エントリー確度" + (sp.kd === "F" ? "F" : "B") + "（割合 " + _bRatioLbl(Math.round(sp.w * 100)) + "）：①基準ラインの分＋②確定待ちor直上VAPの分＝合計";
  if (vertical === "hissan") {   // 2026-11-20q 記録フォーム：ひっ算の形（①／＋②／線／合計）ユーザー指示
    // 2026-11-20z6 ①②の印は左の列・金額は右の列でそろえる（ユーザー指示「①②はきれいに縦並び・金額が無くても ー円」）
    var _opS = { color: "#9CA3AF", fontWeight: 700, minWidth: 12 };
    var _lbS = { fontSize: "0.8em", color: "#9A3412", fontWeight: 800 };
    var _amt = function(v) { return React.createElement("span", { style: { fontWeight: 700, color: v == null ? "#9CA3AF" : _elPnlColor(v), textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } }, v == null ? "ー円" : _f(v)); };
    var _g = function(op, lbl, v) { return [React.createElement("span", { key: "o" + lbl, style: _opS }, op), React.createElement("span", { key: "l" + lbl, style: _lbS }, lbl), React.createElement("span", { key: "a" + lbl, style: { textAlign: "right" } }, _amt(v))]; };
    return React.createElement("div", { title: _tt, style: { display: "inline-grid", gridTemplateColumns: "auto auto auto", columnGap: 6, alignItems: "baseline", lineHeight: 1.35, fontSize: fs || 14 } },
      _g("", "①", sp.a), _g("＋", "②", sp.b),
      React.createElement("div", { key: "tot", style: { gridColumn: "1 / span 3", display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 3, whiteSpace: "nowrap", borderTop: "2px solid #57534E", paddingTop: 2, marginTop: 2 } }, badge || null, _tot));
  }
  if (vertical) return React.createElement("div", { title: _tt, style: { display: "inline-flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1.2 } },
    _y(sp.a, "①"), _op("＋"), _y(sp.b, "②"), React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", borderTop: "1px solid #FDBA74", paddingTop: 1, marginTop: 1 } }, badge || null, _op("＝"), _tot));   // グレードは合計の行に 2026-11-20p
  return React.createElement("span", { title: _tt, style: { display: "inline-flex", alignItems: "baseline", gap: 5, flexWrap: "wrap" } }, _y(sp.a, "①"), _op("＋"), _y(sp.b, "②"), _op("＝"), _tot);
}

// ===== 1000株換算 2026-11-20s（ユーザー決定「すべて1000株換算」・計算と保存は100株のまま・表示だけ10倍）=====
//   損益の正本関数（下のリスト）の「いちばん外側の呼び出し」だけ結果を _SN_K 倍する＝内側の入れ子呼び出しは100株のまま（_EL_K_IN）。
//   ＝表・合計・分析・ホーム・カレンダーの想定損益はすべて1000株換算になる。保存値（plannedPnl/holdPnl/hold2Pnl・設定）は100株のまま。
//   ⚠️記録フォームが保存する値（fPlan/fHoldPnlVal/fHold2PnlVal）は _snK100(fn) で100株のまま計算する。
//   ⚠️株数で実額へ直す所（理論値・按分）は ÷100 → ÷1000（_snShareMul・_kbConvParts）。実現損益の換算額も ×1000（_elPer100Of）。
var _SN_K = 10, _SN_KSH = 1000, _EL_K_IN = 0;
var _SN_STOP_ALLOW_YEN = 15000, _SN_STOP_ALLOW_SH = 1000;   // 1トレードの許容損切り額（推奨損切り値・Bの記録フォーム）2026-11-20w ユーザー指定
function _snKv(v, f) { return (v == null || isNaN(v)) ? v : Math.round(v * (f == null ? _SN_K : f)); }
// 倍率：通常は1000株換算（×_SN_K）。確度Dの記録は株数の分だけ（×株数/100）2026-11-20z（第1引数が記録のとき）
function _snKFac(a0) { return (a0 && typeof a0 === "object" && a0.kakudo === "E") ? _dSharesOf(a0) / 100 : _SN_K; }   // 2026-12-07 F は合計1000株（Aと同じ）＝株数で割り引かない
function _snK100(fn) { _EL_K_IN++; try { return fn(); } finally { _EL_K_IN--; } }
function _elKWrap(fn, kind) {
  return function() {
    if (_EL_K_IN) return fn.apply(null, arguments);
    _EL_K_IN++;
    var v;
    try { v = fn.apply(null, arguments); } finally { _EL_K_IN--; }
    if (v == null) return v;
    var f = _snKFac(arguments[0]);
    if (kind === "num") return (typeof v === "number") ? _snKv(v, f) : v;
    if (kind === "parts") return Object.assign({}, v, { main: v.main == null ? v.main : _snKv(v.main, f), ref: v.ref == null ? v.ref : _snKv(v.ref, f) });
    if (kind === "ladder") return Object.assign({}, v, { stopPnl: _snKv(v.stopPnl, f), maxPnl: _snKv(v.maxPnl, f), finalPnl: _snKv(v.finalPnl, f),
      items: (v.items || []).map(function(it) { return Object.assign({}, it, { pnl: _snKv(it.pnl, f) }); }) });
    return v;
  };
}
_elDynPlanned = _elKWrap(_elDynPlanned, "num");
_elDynHold = _elKWrap(_elDynHold, "num");
_elDynHold2 = _elKWrap(_elDynHold2, "num");
_elDynHoldAt = _elKWrap(_elDynHoldAt, "num");
_elDynHoldNoStop = _elKWrap(_elDynHoldNoStop, "num");
_elHoldWidthPnl = _elKWrap(_elHoldWidthPnl, "num");
_elH1HeldBase = _elKWrap(_elH1HeldBase, "num");
_elRuleHoldPnl = _elKWrap(_elRuleHoldPnl, "num");
_elHold1TotParts = _elKWrap(_elHold1TotParts, "parts");
_elHold2TotPartsFixed = _elKWrap(_elHold2TotPartsFixed, "parts");
_elHoldFinalParts = _elKWrap(_elHoldFinalParts, "parts");
_elHoldFinalParts0 = _elKWrap(_elHoldFinalParts0, "parts");
_epHoldLadder = _elKWrap(_epHoldLadder, "ladder");

// ===== 日別損益マップ（ホーム/カレンダー/早見パネルの単一源）2026-08-17 =====
// 【なぜ作ったか】ホームの月次チップ(_mAgg)とカレンダーの日次バッジ(gradeByDate)が、それぞれ独自に
//   `signal.realizedPnl` **だけ**を集計していた。実現損益はほぼ未記録なので両方ともほぼ0円で出ており、
//   さらに `item.pnl`（取引テーブル側の損益）も拾っていなかった＝アプリ内でここだけ基準が違っていた。
// 【基準】記録帳・💰全体損益と同じ「想定損益」_elHoldFinalParts(...).main。**単位は元から1000株換算**なので
//   換算処理は不要（グレードは通常スケール _profitGradeFromPnl＝S:2501円〜。実額スケールの_profitGradeFromPnlRealと混ぜないこと）。
// 【除外規約】_elFinalPnlOf（app-06 L6387）と完全に同一: データ算入外(_elInclTotalAmt)・時間かぶり除外(_elCollExcluded)・
//   EP×見送り(_epIsXSkip)。ここを変えると記録帳の🏷銘柄別/🎯グレード別と黙ってずれるので、直すときは両方直すこと。
// 【実現損益】real(1000株換算)/realRaw(実額)を別建てで持つ＝早見パネルの併記用。_elRealPnlPairと同じ規約（item.pnl優先）。
// 【キャッシュ】単一スロット・data参照の同一性判定（_epnCollectSignals app-04 L3376 と同じ手口）。
//   dataはsaveで必ず新オブジェクトになる＝参照が変われば自動失効。純粋関数なので結果は不変。
//   ホーム(app-08)とカレンダー(app-05)が同じ描画で2回呼ぶため、これが無いと全チャート走査が毎回2回走る。
var _snDpmCacheIn = null, _snDpmCacheOut = null;
function _snDailyPnlMap(data) {
  if (data && _snDpmCacheIn === data) return _snDpmCacheOut;
  var out = {};
  if (data && data.charts) {
    _elCollectAllSignals(data).forEach(function(r) {
      var s = r.signal;
      if (!s || !r.date) return;
      if (!_elInclTotalAmt(data, r)) return;
      if (_elIsProvisional(s)) return;   // 仮シグナルは金額に入れない（記録帳 _elTotAccum と同じ）2026-10-04。includeInTotal が true の仮記録があるとホームだけ金額に入っていた
      if (!_elAmtRecOk(r)) return;   // 算入銘柄フィルタ 2026-10-01（ホーム月次・カレンダー・📊早見はここが単一源）
      // 旧記録（schemeなし＝ＥＰ起算方式へ移行できていない記録）を除外 2026-10-04。
      // 記録帳は最初から _epIsV2 で丸ごと外している（件数カードの「v2記録のみ」）のに、
      // こちらだけ拾っていたため、同じ月でカレンダーと記録帳の合計が合わなかった
      // （ユーザー指摘 2026-10-04「9月の合計額違わない？」）。ランダム差分テスト40試行で、
      // 両者の食い違いはこの1要因だけであることを確認済み。ユーザー選択で記録帳側に揃えた。
      // 除外した分は記録帳の「旧記録」帯（_oldRecNote・app-06）で件数と金額を見せる。
      if (!_epIsV2(s)) return;
      if (_vapWorld(r.date) && _vapOf(s) == null) {   // 8/20以降でVAP値が未入力の記録は記録帳(_v2recsAll)と同じく金額に入れない 2026-10-04（合計が食い違っていた）
        var _uo = out[r.date] || (out[r.date] = { final: null, finalCnt: 0, win: 0, loss: 0, even: 0, real: null, realRaw: null, realCnt: 0, realHasShares: false, cnt: 0, eqCnt: 0, eqPnl: 0, eqPnlCnt: 0 });
        _uo.vapUnset = (_uo.vapUnset || 0) + 1; if (_elUkiYes(s)) _uo.vapUnsetUki = (_uo.vapUnsetUki || 0) + 1;   // カレンダーの⚡印用
        return;
      }
      if (_elCollExcluded(data, r)) return;
      var o = out[r.date] || (out[r.date] = { final: null, finalCnt: 0, win: 0, loss: 0, even: 0,
        real: null, realRaw: null, realCnt: 0, realHasShares: false, cnt: 0, eqCnt: 0, eqPnl: 0, eqPnlCnt: 0 });
      var ai = _elAlphaInfo(r, data);
      if (_elFillRiskRec(r)) {   // 指値同値＝未約定として金額に入らない記録の件数と「約定していたら」の仮想損益 2026-10-04
        o.eqCnt++;
        var _eqp = _elFillEqPnl(s, ai.alpha, ai.cutLine);
        if (_eqp != null) { o.eqPnl += _eqp; o.eqPnlCnt++; }
      }
      if (!_epIsXSkip(s, ai.alpha)) {
        var fp = _elHoldFinalParts(s, ai.alpha, ai.cutLine);
        if (fp && fp.main != null) {
          o.final = (o.final || 0) + fp.main;
          o.finalCnt++;
          if (fp.main > 0) o.win++; else if (fp.main < 0) o.loss++; else o.even++;
        }
      }
      if (_elIsEntered(s, r.item)) {
        o.cnt++;
        var pr = _elRealPnlPair(s, r.item);
        if (pr.real != null) {
          o.realRaw = (o.realRaw || 0) + pr.real;
          o.real = (o.real || 0) + (pr.per100 != null ? pr.per100 : pr.real);   // 株数未入力は換算しようがないので実額をそのまま足す（_elTotAccumと同じ）
          o.realCnt++;
          if (pr.shares > 0) o.realHasShares = true;
        }
      }
    });
  }
  if (data) { _snDpmCacheIn = data; _snDpmCacheOut = out; }
  return out;
}

// 月の集計＋営業日数。ヘッダの「12/20営業日」・チップの「1日あたり」・早見パネルが**全部この1つの戻り値**を見る＝分母が食い違わない。
// bizTotal＝その月**全体**の営業日数（未来ぶんも含む）／bizDone＝当日までの営業日数（過去月=bizTotal・未来月=0）。
//   「1日あたり」の分母は bizDone（当月は途中なので全体で割ると過少に出る）。全体損益の_bizDaysIn(k,gg,full)と同じ考え方。
// 営業日の判定は _fmIsBizDay＋_buildHolidayDateSet＝カレンダーの祝日バッジと同じセットなので、表示が食い違いようがない。
function _snMonthPnlAgg(data, year, month) {
  var dayMap = _snDailyPnlMap(data);
  var holi = _buildHolidayDateSet(data && data.trades, data && data.custom && data.custom.eventCategories);
  var today = todayStr();
  var last = new Date(year, month + 1, 0).getDate();
  // oldRuleCnt 2026-08-17j: この月に含まれる**旧ルール期間**（_EL_RULE_SINCE より前）の記録件数。
  //   記録帳の💰全体損益は旧ルール期間を薄く表示して合計・平均から外している(_keyIsOld)が、
  //   ホーム側は月をそのまま見る場所なので**除外はせず「含んでいる」と明示する**（ユーザー判断 2026-08-17）。
  var o = { final: 0, finalCnt: 0, win: 0, loss: 0, even: 0, real: 0, realRaw: 0, realCnt: 0, realHasShares: false,
    cnt: 0, eqCnt: 0, eqPnl: 0, eqPnlCnt: 0, bizTotal: 0, bizDone: 0, tradedDays: 0, best: null, worst: null, maxDD: 0, series: [], oldRuleCnt: 0 };
  var cum = 0, peak = 0;
  for (var d = 1; d <= last; d++) {
    var ds = dateFmt(year, month, d);
    if (_fmIsBizDay(ds, holi)) { o.bizTotal++; if (ds <= today) o.bizDone++; }
    var e = dayMap[ds];
    if (!e) continue;
    o.cnt += e.cnt;
    o.eqCnt += (e.eqCnt || 0); o.eqPnl += (e.eqPnl || 0); o.eqPnlCnt += (e.eqPnlCnt || 0);   // 指値同値の件数と仮想損益（final の有無に関わらず数える）
    if (typeof _elIsOldRule === "function" && _elIsOldRule(ds)) o.oldRuleCnt += (e.finalCnt || 0);
    if (e.realCnt) {
      o.realRaw += e.realRaw; o.real += e.real; o.realCnt += e.realCnt;
      if (e.realHasShares) o.realHasShares = true;
    }
    if (e.final == null) continue;
    o.final += e.final; o.finalCnt += e.finalCnt;
    o.win += e.win; o.loss += e.loss; o.even += e.even;
    o.tradedDays++;
    cum += e.final;
    if (cum > peak) peak = cum;
    if (peak - cum > o.maxDD) o.maxDD = peak - cum;
    o.series.push({ date: ds, day: d, pnl: e.final, cum: cum });
    if (o.best == null || e.final > o.best.pnl) o.best = { date: ds, day: d, pnl: e.final };
    if (o.worst == null || e.final < o.worst.pnl) o.worst = { date: ds, day: d, pnl: e.final };
  }
  return o;
}

// 「12/20営業日」（当月＝経過/全体）／「20営業日」（過去・未来月）。ヘッダのピルと早見パネルの見出しで同じ文言を使うための単一源。
function _snBizDaysLabel(agg, year, month) {
  var now = new Date();
  var isCur = (year === now.getFullYear() && month === now.getMonth());
  return isCur ? (agg.bizDone + "/" + agg.bizTotal + "営業日") : (agg.bizTotal + "営業日");
}

function _snYen(v) { return (v > 0 ? "+" : "") + Math.round(v).toLocaleString() + "円"; }
function _snPnlCol(v) { return v > 0 ? "#C0392B" : v < 0 ? "#1E8449" : "#888"; }

// 累積損益のスパークライン。0ラインを破線で入れる＝プラス圏/マイナス圏がひと目で分かる。
// preserveAspectRatio="none"＝横は枠いっぱいに伸ばす（日数が月ごとに違っても幅が揃う）。
function _snSparkline(series, w, h) {
  if (!series || series.length < 2) return null;
  var vals = series.map(function(p) { return p.cum; }).concat([0]);
  var mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
  var span = (mx - mn) || 1;
  var xAt = function(i) { return (i / (series.length - 1)) * (w - 2) + 1; };
  var yAt = function(v) { return h - 1 - ((v - mn) / span) * (h - 2); };
  var last = series[series.length - 1].cum;
  return React.createElement("svg", {
    width: "100%", height: h, viewBox: "0 0 " + w + " " + h, preserveAspectRatio: "none", style: { display: "block" }
  },
    React.createElement("line", { x1: 0, y1: yAt(0), x2: w, y2: yAt(0), stroke: "#ddd", strokeWidth: 1, strokeDasharray: "3 2" }),
    React.createElement("polyline", { points: series.map(function(p, i) { return xAt(i) + "," + yAt(p.cum); }).join(" "),
      fill: "none", stroke: _snPnlCol(last), strokeWidth: 1.6, strokeLinejoin: "round" }),
    React.createElement("circle", { cx: xAt(series.length - 1), cy: yAt(last), r: 2.4, fill: _snPnlCol(last) })
  );
}

// 📊 今月の損益 早見パネル（2026-08-17 ユーザー要望「同画面のどこかに損益に関する情報を早見したい」）。
// 置き場所はカレンダー下の**日別詳細プレビュー枠の「未ホバー時」**＝今まで「日付にカーソルを合わせると…」だけ出ていた死にスペース。
//   日付にカーソルを乗せれば従来どおり CalendarPreview に差し替わる＝既存の挙動は一切失っていない。
// ⚠️この枠は !IS_TOUCH（PCのみ）。スマホでも損益を見たい場合はホームの4チップ（app-08）が受け持つ。
// 数値は全て _snMonthPnlAgg の1つの戻り値から出す＝ヘッダのピル/チップと必ず一致する。
function _SnMonthPnlPanel(_refSnMp) {
  var agg = _refSnMp.agg, year = _refSnMp.year, month = _refSnMp.month;
  var perDay = agg.bizDone > 0 ? Math.round(agg.final / agg.bizDone) : null;
  var winPct = agg.finalCnt > 0 ? Math.round(agg.win / agg.finalCnt * 100) : null;
  var eqTot = agg.final + agg.eqPnl;   // 指値同値の仮想損益を足した合計。1日あたりはこの合計に対して出す（同値分だけの1日平均は出さない）
  var eqPerDay = (agg.bizDone > 0 && agg.eqPnlCnt > 0) ? Math.round(eqTot / agg.bizDone) : null;
  var ttl = year + "年" + (month + 1) + "月";
  var _cell = function(label, valNode, subNode, title) {
    return React.createElement("div", { key: label, title: title || undefined, style: { minWidth: 0 } },
      React.createElement("div", { style: { fontSize: 10, color: "#999", fontWeight: 700, marginBottom: 2 } }, label),
      React.createElement("div", { style: { fontSize: 17, fontWeight: 700, lineHeight: 1.2, display: "flex", alignItems: "center", gap: 3 } }, valNode),
      React.createElement("div", { style: { fontSize: 10, color: "#888", fontWeight: 600, marginTop: 2 } }, subNode || " "));
  };
  var _amt = function(v) { return React.createElement("span", { style: { color: _snPnlCol(v) } }, _snYen(v)); };
  return React.createElement("div", {
    style: { marginTop: 12, background: "#fff", border: "1px solid #e0ddd6", borderRadius: 12, padding: "13px 16px 11px" }
  },
    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 } },
      React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#1a1a1a" } }, "📊 " + ttl + "の損益"),
      React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#4338CA", background: "#EEF2FF", border: "1px solid #C7D2FE", borderRadius: 4, padding: "1px 6px" } },
        _snBizDaysLabel(agg, year, month)),
      React.createElement("span", { title: "記録帳・💰全体損益と同じ基準です。実現損益（実際に約定した額）ではなく、記録から出した想定損益（1000株換算）を主に出しています",
        style: { fontSize: 9.5, fontWeight: 700, color: "#6B7280", background: "#F3F4F6", border: "1px solid #D1D5DB", borderRadius: 4, padding: "1px 6px" } },
        "基準: 想定損益・1000株換算"),
      // 旧ルール期間を含む月の明示 2026-08-17j。記録帳側は薄く表示して合計から外しているが、ここでは外さずに注意書きだけ出す。
      agg.oldRuleCnt > 0 ? React.createElement("span", {
        title: "この月には集計ルールが変わる前（" + (typeof _EL_RULE_SINCE === "string" ? _EL_RULE_SINCE : "2026-06-29") + "より前）の記録が " + agg.oldRuleCnt + "件 含まれています。\n記録帳の💰全体損益ではこの期間を薄く表示して合計・平均から外しているため、そちらとは数字が一致しません。",
        style: { fontSize: 9.5, fontWeight: 700, color: "#9A3412", background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 4, padding: "1px 6px" } },
        "⚠️ 旧ルールの記録 " + agg.oldRuleCnt + "件を含む") : null
    ),
    agg.finalCnt === 0 && agg.cnt === 0
      ? React.createElement("div", { style: { fontSize: 11, color: "#bbb", padding: "10px 0", textAlign: "center" } }, ttl + "の記録はまだありません")
      : React.createElement(React.Fragment, null,
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(128px,1fr))", gap: 12, alignItems: "start" } },
          _cell("想定損益", _amt(agg.final),
            agg.finalCnt + "件 / " + agg.tradedDays + "日",
            "想定損益の合計（1000株換算）。母数 " + agg.finalCnt + "件・記録のあった日 " + agg.tradedDays + "日"),
          agg.eqCnt > 0 ? _cell("指値同値",
            agg.eqPnlCnt > 0 ? _amt(agg.eqPnl) : React.createElement("span", { style: { color: "#bbb" } }, "—"),
            React.createElement(React.Fragment, null, agg.eqCnt + "件・未約定扱い" + (agg.eqPnlCnt > 0 ? " / 合計 " + _snYen(eqTot) : "") + " ", (eqPerDay != null) ? _elHoldGradeBadge(_profitGradeFromPnl(eqPerDay, agg.finalCnt + agg.eqPnlCnt)) : null, (eqPerDay != null) ? "1日 " + _snYen(eqPerDay) : null),
            "OS最大＝採用α/VAPちょうど＝最終EPに触れただけで上抜けなかった記録 " + agg.eqCnt + "件。未約定として想定損益には入れていません。金額は『もし約定していたら』の想定損益（手じまい基準・1000株換算）の合計です。合計＝想定損益＋この金額。バッジと1日あたりは合計を経過営業日で割った額（同値分だけの1日平均は出しません）") : null,
          _cell("1日あたり",
            perDay == null ? React.createElement("span", { style: { color: "#bbb" } }, "—")
              : React.createElement(React.Fragment, null, _elHoldGradeBadge(_profitGradeFromPnl(perDay, agg.finalCnt)), _amt(perDay)),
            perDay == null ? "経過営業日なし" : ("経過 " + agg.bizDone + "営業日で割った額"),
            "想定損益 " + _snYen(agg.final) + " ÷ 経過営業日 " + agg.bizDone + "日。記録の無かった日も分母に入れています（他の欄の「1日平均」と同じ割り方）"),
          _cell("実現損益",
            agg.realCnt > 0 ? _amt(agg.real) : React.createElement("span", { style: { color: "#bbb" } }, "—"),
            agg.realCnt > 0 ? (agg.realCnt + "件 / 実額 " + _snYen(agg.realRaw)) : "未記録",
            agg.realCnt > 0
              ? ("実際に約定した損益。上段は1000株換算 " + _snYen(agg.real) + "、下段が実額 " + _snYen(agg.realRaw) + "（" + agg.realCnt + "件）"
                + (agg.realHasShares ? "" : "\n⚠ 株数が入っていない記録があります（換算できないぶんは実額のまま足しています）"))
              : "この月は実現損益が1件も入っていません。上の想定損益は記録から出した値です"),
          _cell("勝率",
            winPct == null ? React.createElement("span", { style: { color: "#bbb" } }, "—")
              : React.createElement("span", { style: { color: "#1a1a1a" } }, winPct + "%"),
            agg.win + "勝" + agg.loss + "敗" + (agg.even ? " / 同値" + agg.even : ""),
            "想定損益がプラスの件数 ÷ 想定損益のある件数（同値は分母に含む）"),
          _cell("最大DD",
            agg.maxDD > 0 ? React.createElement("span", { style: { color: "#1E8449" } }, "−" + Math.round(agg.maxDD).toLocaleString() + "円")
              : React.createElement("span", { style: { color: "#bbb" } }, "—"),
            agg.bizDone > 0 && agg.maxDD > 0 ? ("1日平均−" + Math.round(agg.maxDD / agg.bizDone).toLocaleString() + "円") : null,
            "日次の累積損益が高値から下げた最大幅（この月の中だけで計算）")
        ),
        agg.series.length >= 2 && React.createElement("div", { style: { marginTop: 10, paddingTop: 9, borderTop: "1px dashed #eee" } },
          React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 9.5, color: "#999", fontWeight: 600, marginBottom: 3 } },
            React.createElement("span", null, "累積損益の推移"),
            React.createElement("span", null,
              "最高 ", React.createElement("span", { style: { color: "#C0392B" } }, _snYen(agg.best.pnl) + "(" + (month + 1) + "/" + agg.best.day + ")"),
              "  最悪 ", React.createElement("span", { style: { color: "#1E8449" } }, _snYen(agg.worst.pnl) + "(" + (month + 1) + "/" + agg.worst.day + ")"))),
          _snSparkline(agg.series, 300, 34))
      ),
    React.createElement("div", { style: { marginTop: 9, fontSize: 10, color: "#ccc", textAlign: "center" } },
      "日付にカーソルを合わせるとその日の詳細 / クリックでこの日の全情報")
  );
}

function _elHoldSumBoth(sumH1, sumH2, refH2, refCnt, allMiss, refH1, refCntH1) {
  // allMiss=その集計が全記録E基準未達(全miss)→H1/H2とも「Q 0」表示・参考合計は出さない。
  var _f = function(v) { return allMiss ? _qZeroCell() : (v == null ? React.createElement("span", { style: { color: "#ccc" } }, "—") : React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(v) } }, _elPnlFmt(v))); };
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 3, flexWrap: "wrap", justifyContent: "center", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } },
    React.createElement("span", { key: "h1", style: { display: "inline-flex", alignItems: "center" } }, React.createElement("span", { style: { fontSize: 8, color: "#bbb", fontWeight: 700, marginRight: 1 } }, "①"), _f(sumH1), allMiss ? null : _elHold2RefSuffix(sumH1, refH1, refCntH1)),
    React.createElement("span", { key: "sep", style: { color: "#ddd" } }, "｜"),
    React.createElement("span", { key: "h2", style: { display: "inline-flex", alignItems: "center" } }, React.createElement("span", { style: { fontSize: 8, color: "#bbb", fontWeight: 700, marginRight: 1 } }, "②"), _f(sumH2), allMiss ? null : _elHold2RefSuffix(sumH2, refH2, refCnt)));
}
// === H1(上)/H2(下) 縦積み表示ヘルパー（H列を1列に統合する表で使用）===
// 各部位(高値/値幅/α値比/損益)のReactノードを返す。算出ロジックは_elHoldFlowと同一。
// 2026-07-25 depth引数を追加（3以上＝H3/H4行）。未指定は従来どおり isH2 で1/2＝**depth<=2の経路は1行も変わらない**。
function _elHoldParts(s, alpha, cutLine, isH2, depth) {
  var _d = (depth != null) ? depth : (isH2 ? 2 : 1), _deep = _d >= 3;
  var hs = _deep ? _epHoldView(s, alpha, true, _d) : _epHoldView(s, alpha, isH2);
  // 損切り済み（H2: 想定orH1損切り／H1: 想定損切り）→ 明細を出さず損益列に「ー（ランク 損切額）※損切り済」のみ。
  if (alpha != null) {
    var _psP = _elPlanIsStop(s, alpha, cutLine);
    if (_deep ? _elHoldIsStopAt(s, alpha, cutLine, _d - 1) : (isH2 ? _elHoldIsStop(s, alpha, cutLine) : _psP)) {
      var _samtP = _deep ? _elDynHoldAt(s, alpha, cutLine, _d - 1) : (_psP ? _elDynPlanned(s, alpha, cutLine) : _elDynHold(s, alpha, cutLine));
      if (_samtP != null) return { high: null, width: null, acmp: null, pnl: _elHoldStopDoneNode(_samtP, null, hs, alpha), miss: false, hasAny: true };
    }
  }
  var high = null, width = null, acmp = null, pnl = null, miss = false;
  if (hs.holdHighVal != null) high = React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdHighVal, hs.holdHighSign === "-"), fontWeight: 700 } }, (hs.holdHighSign === "+" ? "↓" : hs.holdHighSign === "-" ? "↑" : "") + hs.holdHighVal);
  if (hs.holdWidth != null) width = React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdWidth, hs.holdWidthSign === "-"), fontWeight: 700 } }, (hs.holdWidthSign === "-" ? "↑" : hs.holdWidthSign === "+" ? "↓" : "↕") + hs.holdWidth);
  if (alpha != null && hs.holdWidth != null) {
    var _hcf = hs.holdWidthSign === "-" ? Number(hs.holdWidth) : hs.holdWidthSign === "+" ? -Number(hs.holdWidth) : 0;
    var _ewH = alpha - _hcf, _ewHAbs = Math.abs(_ewH);
    acmp = _ewH === 0 ? React.createElement("span", { style: { color: "#888" } }, _elAW() + "0") : React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(_ewHAbs, _ewH < 0), fontWeight: 700 } }, _elAW() + (_ewH > 0 ? "↓" : "↑") + _ewHAbs);
  }
  var _h2missP = (isH2 || _deep) && _elH2Miss(s, alpha);  // 想定もH1もE基準未達 → 損益をQ ー円に固定（縦積み表）。
  var holdPnl = _h2missP ? null : ((alpha != null) ? (_deep ? _elDynHoldAt(s, alpha, cutLine, _d) : (isH2 ? _elDynHold2(s, alpha, cutLine) : _elDynHold(hs, alpha, cutLine))) : _elSignedVal(hs.holdPnl, hs.holdPnlSign));
  var res = _h2missP ? "miss" : ((alpha != null) ? _elDynResult(s, alpha, cutLine) : s.result);
  var planStop = (alpha != null) && _elPlanIsStop(s, alpha, cutLine);
  var planVal = (alpha != null) ? _elDynPlanned(s, alpha, cutLine) : null;
  if (holdPnl != null) {
    var hp = holdPnl;
    var pp = _deep ? _elDynHoldAt(s, alpha, cutLine, _d - 1) : (isH2 ? ((alpha != null) ? _elDynHold(s, alpha, cutLine) : _elSignedVal(s.holdPnl, s.holdPnlSign)) : ((alpha != null) ? _elDynPlanned(s, alpha, cutLine) : _elSignedVal(s.plannedPnl, s.plannedPnlSign)));
    var dynHP = (function() {
      if (hp == null) return hs.holdProfit;
      if (!isH2 && (res === "miss" || res === "draw")) return hp > 0 ? "yes" : hp < 0 ? "no" : "none";
      if (pp == null) return isH2 ? (hp > 0 ? "yes" : hp < 0 ? "no" : "none") : hs.holdProfit;
      if (hp === 0) return pp < 0 ? "yes" : pp > 0 ? "mid" : "none";
      if (pp > 0 && hp > 0) return hp > pp ? "yes" : hp < pp ? "mid" : "none";
      if (pp < 0 && hp < 0) return "no";
      if (pp > 0 && hp < 0) return "no";
      if (pp < 0 && hp > 0) return "yes";
      return hs.holdProfit;
    })();
    var symMap = { yes: ["○", "#1E8449"], mid: ["△", "#B45309"], none: ["ー", "#888"], no: ["×", "#C0392B"] };
    var sym = symMap[dynHP];
    var _stopLeftP = _deep
      ? ((alpha != null && _elHoldIsStopAt(s, alpha, cutLine, _d - 1)) ? _elDynHoldAt(s, alpha, cutLine, _d - 1) : null)
      : (isH2
      ? ((alpha != null && _elHoldIsStop(s, alpha, cutLine)) ? (planStop ? planVal : _elDynHold(s, alpha, cutLine)) : null)
      : (planStop ? planVal : null));
    pnl = (_stopLeftP != null && holdPnl != null)
      ? _elHoldStopPnlNode(_stopLeftP, holdPnl)
      : React.createElement("span", { style: { display: "inline-flex", alignItems: "center", fontVariantNumeric: "tabular-nums", fontWeight: 700, whiteSpace: "nowrap" } },
        _elHoldGradeBadge(_profitGradeFromPnl(holdPnl, 1)),
        React.createElement("span", { key: "yen", style: { color: holdPnl > 0 ? "#C0392B" : holdPnl < 0 ? "#1E8449" : "#888" } }, holdPnl.toLocaleString() + "円"),
        sym ? React.createElement("span", { key: "sym", style: { color: sym[1], marginLeft: 2, fontWeight: 800 } }, sym[0]) : null);
  } else if (res === "miss") { miss = true; pnl = _qZeroCell(); }
  return { high: high, width: width, acmp: acmp, pnl: pnl, miss: miss, hasAny: !!(high || width || acmp || pnl) };
}
// 明細表用: H1(上)/H2(下)を内部2行テーブルで縦揃え。列幅を固定(tableLayout:fixed)し記録間でも桁が揃う。
// 左端に「H１」「H２」を表記。H1/H2間に区切り横線。H2行は期待度(○/△/×)→内容。
// 【2026-06-16 参考役は△へ移管】△/損切り済(=参考)は内容を（）で括る(level1・文字は薄くしない)・×/H1撤退(=除外)は（）＋薄く(level2)・○は通常。開き/閉じ括弧を専用列に置いて桁揃え。
function _elHoldStackInner(s, alpha, cutLine) {
  var exp = _elH2ExpAt(s, alpha);   // 次足期待度（採用αでは=s.hold2Exp）2026-07-06e
  var _h2miss = _elH2Miss(s, alpha);
  var _h2ReachedA = _h2miss && s.hold2HighSign === "-" && s.hold2HighVal != null && Number(s.hold2HighVal) >= alpha;  // 想定・H1高値はα未達だがH2高値だけα到達（H2で初めてE基準到達）
  var _h1StopDone = (alpha != null) && _elPlanIsStop(s, alpha, cutLine);   // 想定で損切り→H1も損切り済み表示
  var _h2StopDone = (alpha != null) && _elHoldIsStop(s, alpha, cutLine);   // 想定orH1で損切り→H2は損切り済み表示（期待度問わず）
  var p1 = _h1StopDone ? null : _elHoldParts(s, alpha, cutLine, false);
  var p2 = _h2StopDone ? null : (_h2miss || exp || _elHas2Data(s, alpha)) ? _elHoldParts(s, alpha, cutLine, true) : null;
  var _pnW = 78, _parW = 10, _tblW = 241;
  var _expCol = { "○": "#1E8449", "△": "#B45309", "×": "#C0392B" };
  var _sep = function(ch) { return React.createElement("span", { style: { color: "#ccc" } }, ch); };
  var _paren = function(ch, lvl) { return React.createElement("span", { style: (lvl === 1) ? { color: "#6B3A0F", fontWeight: 900 } : { color: "#888" } }, ch); };  // △(level1)=濃く太く／×・撤退(level2)=薄め
  var _c = function(k, node, ta, w, extra) { return React.createElement("td", { key: k, style: Object.assign({ padding: "0 1px", whiteSpace: "nowrap", verticalAlign: "baseline", textAlign: ta || "center", width: w, overflow: "visible" }, extra || {}) }, node != null ? node : null); };
  var _row = function(rk, lblNode, expNode, p, paren, topB) {
    var bt = topB ? { borderTop: "1px solid #e0d8c8" } : null;
    var btf = (paren >= 2) ? Object.assign({ opacity: 0.6 }, bt) : bt;  // 括弧の中身: △/損切り済(参考=level1)は薄くしない／×・H1撤退(除外=level2)は薄く(0.6)
    return React.createElement("tr", { key: rk },
      _c("lbl", lblNode, "center", 22, Object.assign({ fontSize: 9, color: "#999", fontWeight: 700, paddingRight: 3 }, bt)),
      _c("e", expNode, "center", 14, Object.assign({ paddingRight: 1, fontWeight: 800 }, bt)),
      _c("op", paren ? _paren("（", paren) : null, "center", _parW, bt),
      _c("hi", p && p.high, "right", 26, btf),
      _c("ar", p && p.width ? _sep("→") : null, "center", 10, btf),
      _c("wd", p && p.width, "right", 26, btf),
      _c("s1", p && p.acmp ? _sep("/") : null, "center", 6, btf),
      _c("ac", p && p.acmp, "right", 33, btf),
      _c("s2", p && p.pnl ? _sep("/") : null, "center", 6, btf),
      _c("pn", p ? (p.pnl != null ? p.pnl : React.createElement("span", { style: { color: "#ddd" } }, "—")) : null, "left", _pnW, btf),
      _c("cp", paren ? _paren("）", paren) : null, "center", _parW, bt));
  };
  // 損切り済み行【2026-06-17: ×と同一視】期待度欄を「×（損）」(×=赤・（損）薄)にし、明細(高値→確定値/α値比)＋損切額を
  //  ×期待度と同じ paren=2（（）囲み＋opacity0.6で薄く）で _row と同一列構成に描画＝H1/H2と桁が縦に揃う。isH2でH1/H2明細を切替。
  var _stopRow = function(rk, lblNode, amount, topB, isH2, depth) {
    var hs = _epHoldView(s, alpha, isH2, depth);   // depth未指定は従来（isH2で1/2）2026-07-25
    var _hi = (hs && hs.holdHighVal != null) ? React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdHighVal, hs.holdHighSign === "-"), fontWeight: 700 } }, (hs.holdHighSign === "+" ? "↓" : hs.holdHighSign === "-" ? "↑" : "") + hs.holdHighVal) : null;
    var _wd = (hs && hs.holdWidth != null) ? React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(hs.holdWidth, hs.holdWidthSign === "-"), fontWeight: 700 } }, (hs.holdWidthSign === "-" ? "↑" : hs.holdWidthSign === "+" ? "↓" : "↕") + hs.holdWidth) : null;
    var _ac = null;
    if (hs && alpha != null && hs.holdWidth != null) {
      var _hcf = hs.holdWidthSign === "-" ? Number(hs.holdWidth) : hs.holdWidthSign === "+" ? -Number(hs.holdWidth) : 0;
      var _ewH = alpha - _hcf, _ewHAbs = Math.abs(_ewH);
      _ac = _ewH === 0 ? React.createElement("span", { style: { color: "#888" } }, _elAW() + "0") : React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(_ewHAbs, _ewH < 0), fontWeight: 700 } }, _elAW() + (_ewH > 0 ? "↓" : "↑") + _ewHAbs);
    }
    var _xLoss = React.createElement("span", { style: { color: "#C0392B", fontWeight: 800 } }, "×");
    return _row(rk, lblNode, _xLoss, { high: _hi, width: _wd, acmp: _ac, pnl: _elHoldStopAmtNode(amount) }, 2, topB);
  };
  var hexp = _elH1ExpAt(s, alpha);   // 2026-07-06e
  var h1exp = (hexp && hexp !== "損切り済") ? React.createElement("span", { style: { color: _expCol[hexp] || "#666" } }, hexp) : null;
  var rows = [ _h1StopDone ? _stopRow("h1", "H１", _elDynPlanned(s, alpha, cutLine), false, false) : _row("h1", "H１", h1exp, p1, (hexp === "△" || hexp === "損切り済") ? 1 : (hexp === "×" ? 2 : 0), false) ];
  if (_h2miss) {
    // 想定もH1もE基準未達 → H2は「ー」期待度＋H2明細（損益はQ ー円）。H1と同じ列構成で縦揃え。想定もH1もQなのでH2は常に（）で囲む（H1期待度×と同じ囲み方）。
    rows.push(_row("h2", "H２", React.createElement("span", { title: "H１までE基準未達", style: { color: "#888" } }, "ー"), p2, true, true));
    // H2高値だけα到達（H2で初めてE基準到達）→「H１までE基準未達のため、金額非表示」の補足を1行下に表示。
    if (_h2ReachedA) {
      rows.push(React.createElement("tr", { key: "h2note" },
        React.createElement("td", { key: "n", colSpan: 11, style: { padding: "0 2px 1px", whiteSpace: "nowrap", textAlign: "center", fontSize: 9, color: "#B45309", lineHeight: 1.2 } }, "H１までE基準未達のため、金額非表示")));
    }
  } else if (_h2StopDone) {
    rows.push(_stopRow("h2", "H２", _h1StopDone ? _elDynPlanned(s, alpha, cutLine) : _elDynHold(s, alpha, cutLine), true, true));
  } else {
    // 「損切り済」は_h2StopDone(想定orH1で損切り)時のみ意味を持つ表記。ここはH2が成立する分岐なので期待度として出さない。
    var h2exp = (exp && exp !== "損切り済") ? React.createElement("span", { style: { color: _expCol[exp] || "#666" } }, exp) : null;
    var _epTriH2 = _epIsTriEntry(s, alpha);  // EPが△（△確信度エントリー）→ H2○でも（）内（参考）で囲む
    // H2○でもH1=△ or EP△でチェーンが切れていれば参考(level1)で（）囲み。合計(_elHoldFinalParts)の（）内計算と一致。
    rows.push(_row("h2", "H２", h2exp, p2, (hexp === "×" || hexp === "損切り済" || exp === "×") ? 2 : ((exp === "△" || exp === "損切り済" || hexp === "△" || _epTriH2) ? 1 : 0), true));
  }
  // 2026-07-25 H3・H4行（想定損益を手じまいまで伸ばしたので内訳も伸ばす）: **その足まで実際に保有した記録だけ**行を足す＝
  //   1段前の保有判断が○/△かつ足がある場合のみ。×/損切り済/未設定で降りた記録・EPがOS3の記録は1行も増えない（従来と同じ見た目）。
  var _maxDS = _elHoldMaxDepth(s, alpha);
  if (!_h2miss && !_h2StopDone && _maxDS >= 3 && alpha != null) {
    var _rS = _epResolve(s, alpha);
    if (_rS && _rS.judge === "ok" && _rS.epIdx >= 0 && (hexp === "○" || hexp === "△") && (exp === "○" || exp === "△")) {
      var _chainS = !_epIsTriEntry(s, alpha) && hexp === "○" && exp === "○";
      var _cutS = cutLine != null ? cutLine : 15;
      var _lblJP = { 3: "H３", 4: "H４" };
      for (var _dS = 3; _dS <= _maxDS; _dS++) {
        var _lgS2 = _rS.legs[_rS.epIdx + _dS];
        if (!_lgS2 || (_lgS2.h == null && _lgS2.c == null)) break;
        var _peS = _epNextExpAt(s, _rS.epIdx + _dS - 1);
        if (_peS !== "○" && _peS !== "△") break;   // ここで手じまい済み＝行を出さない
        var _lblS = _lblJP[_dS] || ("H" + _dS);
        if (_elHoldIsStopAt(s, alpha, _cutS, _dS - 1)) { rows.push(_stopRow("h" + _dS, _lblS, _elDynHoldAt(s, alpha, cutLine, _dS - 1), true, true, _dS)); break; }
        var _pS = _elHoldParts(s, alpha, cutLine, true, _dS);
        var _peNode = React.createElement("span", { style: { color: _expCol[_peS] || "#666" } }, _peS);
        rows.push(_row("h" + _dS, _lblS, _peNode, _pS, (_peS === "○" && _chainS) ? 0 : 1, true));
        if (_peS !== "○") _chainS = false;
        if (_epStopTouch(s, alpha, _rS.epIdx + _dS, _cutS)) break;   // この足で損切り＝ここで手じまい
      }
    }
  }
  return React.createElement("table", { style: { borderCollapse: "collapse", margin: 0, fontSize: 11, fontVariantNumeric: "tabular-nums", lineHeight: 1.5, tableLayout: "fixed", width: _tblW } }, React.createElement("tbody", null, rows));
}
// 明細表(フロー表示)用: H列を1セルに統合(H1上/H2下)。colSpan:2で旧2列分の幅を占有し他のcolSpanは不変。
function _elHoldTd2(s, alpha, cutLine, tdStyle, capNote) {
  // E未達(ノートレード)はH損益欄を「ー」のみ表示（v2=judge"miss"・旧記録=_elH2Miss）。E=×は参考表示を維持。
  var _tdMiss = false;
  if (s && alpha != null) {
    if (_epIsV2(s)) { var _rT = _epResolve(s, alpha); _tdMiss = !!(_rT && _rT.judge === "miss"); }
    else _tdMiss = _elH2Miss(s, alpha);
  }
  if (_tdMiss) return [ React.createElement("td", { key: "hc", colSpan: 2, style: tdStyle }, React.createElement("span", { style: { color: "#ccc" } }, "ー") ) ];
  if (_epIsXSkip(s, alpha)) {
    // ×見送り: 取引していた場合のH1/H2を「×見送り」付き・薄く参考表示（本合計・（）参考とも算入無し＝表示と×見送り分析専用）。
    return [ React.createElement("td", { key: "hc", colSpan: 2, style: tdStyle },
      React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 3, whiteSpace: "nowrap", opacity: 0.7 } },
        React.createElement("span", { style: { fontSize: 12, color: "#1E8449", fontWeight: 800 } }, "×"),
        _elHoldStackInner(_epAsTraded(s, alpha), alpha, cutLine)), capNote || null) ];
  }
  return [ React.createElement("td", { key: "hc", colSpan: 2, style: tdStyle }, _elHoldStackInner(s, alpha, cutLine), capNote || null) ];
}
// 明細の「詳細損益」セル(1記録): EP(_epPnlCell)を上段・H1/H2(_elHoldStackInner)を下段に縦積み＝旧EP損益列＋H損益列を1セルに統合 2026-07-10。miss/×見送り分岐は_elHoldTd2と同一（矢印つき明細を維持）。
// ④ 決済サマリー行（2026-07-13 ユーザー承認・案A最下段）: 「最高↑18 → 決済↓3（H2）」＝EP足から手仕舞い足までの高値の最大（どこまで逆行したか）と、
// 想定損益(_elHoldFinalParts.main)と同じ手仕舞い足の確定値。損切り記録は「最高↑26 → 損切（H1）」。手仕舞い足＝損切り足／非損切りは次足期待度○のみ次足へ（H2まで）。
// E成立(judge ok)のv2記録のみ・それ以外はnull（行を出さない）。
// 決済サマリーの素の値（最高値mx・手仕舞い足の確定値exitC・損切りstopped・足ラベルlbl）を返す共通ヘルパー。_elRideSummaryNode（詳細表示）と_elRideMiniNode（簡易表示）が共用。
function _elRideVals(s, alpha, cutLine) {
  cutLine = Infinity;   // 2026-11-16 損切り撤去（旧記録の経路も含めライン判定を無効化）
  if (!s || !_epIsV2(s) || alpha == null) return null;
  var r = _epResolve(s, alpha);
  if (!r || r.epIdx < 0 || r.judge !== "ok") return null;
  var cut = cutLine != null ? cutLine : 15;
  var legs = _epLegs(s);
  // 手じまい足＝「次足期待度で降りる足(_expD)」と「損切り足(_stopD)」の“早い方”。2026-07-16修正:
  //  旧実装は損切り判定を無条件で優先していたため、期待度×より後の足で損切りが検出されると手じまいがそこまで伸び、
  //  最高(mx)/確定(exitC)に期待度×以降の足が混入して想定損益額(_elHoldFinalParts)・打ち切り最高値(_elOsMaxCapped)と食い違っていた。
  //  損切りは期待度手じまいより後には起こり得ないので_expDでキャップする。△(中間)は継続扱い＝×/損切り済/未設定のみで降りる（_elOsMaxCapped/_elHoldFinalPartsと同規約）。
  var _cutExp = function(e) { return e === "×" || e === "損切り済" || !e; };
  var _h1e = _epNextExpAt(s, r.epIdx), _h2e = _epNextExpAt(s, r.epIdx + 1);
  var _expD = _cutExp(_h1e) ? 0 : _cutExp(_h2e) ? 1 : 2;   // 期待度ベースの手じまい足
  // 2026-07-25 H2固定→N段: H2まで○/△で続いていれば、○/△が続く限り最後の足まで手じまいを伸ばす（想定損益_elHoldFinalPartsと同じ深さ）。
  var _maxD = _elHoldMaxDepth(s, alpha);
  if (_expD === 2) { for (var _dd = 3; _dd <= _maxD; _dd++) { if (_cutExp(_epNextExpAt(s, r.epIdx + _dd - 1))) break; _expD = _dd; } }
  var _sp = _elPlanIsStop(s, alpha, cut);
  var _s1 = !_sp && _elHoldIsStop(s, alpha, cut);
  var _s2 = !_sp && !_s1 && _elHas2Data(s, alpha) && !_elH2Miss(s, alpha) && _elHoldIsStop2(s, alpha, cut);
  var _stopD = _sp ? 0 : _s1 ? 1 : _s2 ? 2 : null;   // 損切り足（無ければnull）
  if (_stopD == null) { for (var _sd = 3; _sd <= _maxD; _sd++) { if (_epStopTouch(s, alpha, r.epIdx + _sd, cut)) { _stopD = _sd; break; } } }   // 2026-07-25 3段目以降の損切り足
  var exitD, stopped;
  if (_stopD != null && _stopD <= _expD) { exitD = _stopD; stopped = true; }   // 期待度手じまいまでに損切り→損切り足で確定
  else { exitD = _expD; stopped = false; }                                     // 期待度×/損切り済/未設定で手じまい（以降の損切りは発生しない）
  while (exitD > 0 && !legs[r.epIdx + exitD]) exitD--;
  var mx = null;
  for (var i = r.epIdx; i <= r.epIdx + exitD && i < legs.length; i++) { var h = legs[i] && legs[i].h; if (h != null && (mx == null || h > mx)) mx = h; }
  var exitLeg = legs[r.epIdx + exitD] || null;
  var exitC = exitLeg ? exitLeg.c : null;
  var lbl = exitD === 0 ? "EP" : "H" + exitD;
  if (mx == null && exitC == null && !stopped) return null;
  // 2026-07-27 終値撤退方式: stopped＝損切りラインに触れた（＝撤退トリガーが引かれた）。
  // 撤退はその足の終値なので、損切り扱いになるのは終値が損側（終値>α＝(α−終値)<0）のときだけ。
  // 終値不明は判定できないので、ラインに触れた事実を優先して損切り扱いにする（旧方式と同じ側に倒す）。
  var _px = (r.ce && r.px != null) ? r.px : alpha;   // 確定足エントリーは終値が約定値
  var stoppedLoss = !!(stopped && (exitC == null || (_px != null && exitC > _px)));
  return { mx: mx, exitC: exitC, stopped: stopped, stoppedLoss: stoppedLoss, lbl: lbl, epIdx: r.epIdx, exitD: exitD, exitIdx: r.epIdx + exitD };   // exitIdx=手じまい足の0基点レグindex（OS1=0）＝時間かぶり除外の手じまい時刻算出用 2026-07-16
}
function _elRideSummaryNode(s, alpha, cutLine) {
  var v = _elRideVals(s, alpha, cutLine);
  if (!v) return null;
  var _sml = function(t, col) { return React.createElement("span", { style: { fontSize: 9, color: col || "#B45309", fontWeight: 700, flexShrink: 0 } }, t); };
  return React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 3, whiteSpace: "nowrap", borderTop: "1px dashed #d8cbb8", marginTop: 2, paddingTop: 1 } },
    _sml("最高"),
    _epSignedNode(v.mx, "mx"),
    React.createElement("span", { style: { color: "#bbb", fontSize: "0.9em" } }, "→"),
    v.stoppedLoss
      ? React.createElement("span", { style: { fontSize: 10, fontWeight: 800, color: "#1E8449" } }, "損切（" + v.lbl + "）")
      : React.createElement("span", { style: { display: "inline-flex", alignItems: "baseline", gap: 2 } },
          _sml("決済"),
          _epSignedNode(v.exitC, "ec"),
          React.createElement("span", { style: { fontSize: 9, color: "#9CA3AF" } }, "（" + v.lbl + "）")));
}
// 想定損益セル本体の下に出す簡易版（2026-07-13 ユーザー要望）: 手じまいまでの最高値→手じまい時点の確定値を「↑17→↓23」の矢印＋数値のみで表示。E成立(judge ok)のv2記録のみ（それ以外はnull＝非表示）。
function _elRideMiniNode(s, alpha, cutLine) {
  return null;   // 2026-11-20p 想定損益・詳細欄の「↑〇→↓〇」は全記録で出さない（ユーザー指示）
  if (_elEqSelf(s, alpha)) return React.createElement("div", { style: { opacity: 0.6 } }, _elFillEqLoose(function() { return _elRideMiniNode(s, alpha, cutLine); }));
  var v = _elRideVals(s, alpha, cutLine);
  if (!v) return null;
  return React.createElement("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "center", gap: 2, whiteSpace: "nowrap", fontSize: 10, marginTop: 1 } },
    _epSignedNode(v.mx, "mx"),
    React.createElement("span", { style: { color: "#bbb", fontSize: "0.9em" } }, "→"),
    _epSignedNode(v.exitC, "ec"));
}
// 記録表「損切り」セル内容: その行の採用損切り値（α値セルの隣に表示・_elAlphaInfo/α直指定と同じcutLine）。無ければ「—」。2026-07-16 列追加。
function _elCutValNode(cutLine) {
  if (cutLine == null) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  return React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#0369A1", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } }, cutLine + "円");
}
// 記録の「EP水準値（高値）」＝OS・損益詳細の「EP ↑○」の○。α未達(miss)/EP未成立ならnull。返り値は符号つき数値（上=正／下=負）。※2026-07-18eでライン列は実価格(_elLineInner)へ変更＝現在この関数は未使用（EP水準値が再び必要になれば流用可）。
function _elEpHighVal(s, alpha, cutLine) {
  if (!s || alpha == null) return null;
  if (_elDynResult(s, alpha, cutLine) === "miss") return null;   // α未達＝EPが立たない
  var eph = null;
  if (_epIsV2(s)) {
    var r = _epResolve(s, alpha);
    if (!r || r.judge === "miss" || !r.ep) return null;
    eph = r.ep.h;
  } else {
    if (s.osVal == null || s.osVal === "") return null;
    eph = Number(s.osVal);
  }
  return (eph == null || isNaN(eph)) ? null : eph;
}
// 記録表「ライン」セルの中身(td無し): 水準線値／予定EP額（水準線＋合計α）／予定損切りライン額（EP＋損切り値）／実現到達（水準線＋手じまいまでの最高値mx）を6行(各 ラベル／額)で縦積み＝実価格（円）。EPナビ/フォームの「予定EP」「予定損切りライン」と同じ実価格。水準線値(levelPrice)未入力は「—」・実現到達はE成立(v2)行のみ（未成立/α未達は「—」）。2026-07-18e実価格化。2026-07-24 EPの上に「水準」・損切の下に「実現到達」を追加（実現到達＝水準線＋_elRideVals.mx＝手じまいまでに到達した最高値・OS値ではなく実価格）。合計α=各行の採用α・損切り値=採用損切り値。
function _elLineInner(s, alpha, cutLine) {   // 2026-11-20 表のライン欄＝基準ラインの種類（大RNなど・分足付きはそのまま）と最終EP①（基準ライン＋採用VAP/α）の縦並び。確度Bで直上VAPがあれば最終EP②も（①②の2段）
  var lv = (s && s.levelPrice != null && s.levelPrice !== "" && !isNaN(Number(s.levelPrice))) ? Number(s.levelPrice) : null;
  var a = (alpha != null && alpha !== "" && !isNaN(Number(alpha))) ? Number(alpha) : null;
  var ep1 = (lv != null && a != null) ? Math.round((lv + a) * 100) / 100 : null;
  var _kd = _kakudoOf(s), _tp = _kdBLike(_kd) ? _epCeTopRel(s) : null;
  var ep2 = (lv != null && _tp != null) ? Math.round((lv + _tp) * 100) / 100 : null;
  if (_kd === "D" && ep1 != null) {   // 2026-11-22b Dは ①②とも実際に入った値（①＝終値か直上VAP）・②が入らなければ「①+〇」
    var _sdL = _elSplitDef(_elBReal(s), a), _r1 = _sdL ? _epResolve(_sdL.sA, _sdL.aA) : null;
    if (_r1 && _r1.epIdx >= 0 && _r1.judge === "ok") ep1 = Math.round((lv + Number(_r1.px)) * 100) / 100;
    else { var _t1 = _epCeTopRel(s); if (_t1 != null && a != null && _t1 > a) ep1 = Math.round((lv + _t1) * 100) / 100; }
    if (_sdL) { var _r2 = _epResolve(_sdL.sC, _sdL.aC); ep2 = (_r2 && _r2.epIdx >= 0 && _r2.judge === "ok") ? Math.round((lv + _sdL.aC) * 100) / 100 : (_sdL.off != null ? "①+" + _sdL.off : (_sdL.top2 && _sdL.aC != null ? Math.round((lv + _sdL.aC) * 100) / 100 : null)); }
  }
  var _tags = s ? (s.tags && s.tags.length > 0 ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : [])) : [];
  var _kinds = [];
  _tags.forEach(function(_t) { var _b = _elBJoin(s, _t); if (!_b) return; _b = String(_b).replace(/^1・5分:/, ""); _b.split(/ (?=[15]分:)/).forEach(function(_bp) { if (_bp && _kinds.indexOf(_bp) < 0) _kinds.push(_bp); }); });
  var _num = function(k, v, mark) { return React.createElement("span", { key: k, title: mark ? "最終EP" + mark : "最終EP", style: { fontSize: 11, fontWeight: 700, color: "#334155", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } },
    mark ? React.createElement("span", { style: { fontSize: 9, color: "#94A3B8", marginRight: 1 } }, mark) : null, v); };
  return React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.2 } },
    _kinds.length ? _kinds.map(function(_k, _i) { return React.createElement("span", { key: "k" + _i, style: { fontSize: 10, fontWeight: 700, color: "#64748B", whiteSpace: "nowrap" } }, _k); }) : null,
    ep1 == null ? React.createElement("span", { key: "n", style: { color: "#ccc", fontWeight: 700, fontSize: 11 } }, "—")
      : (ep2 != null ? [_num("e1", ep1, "①"), _num("e2", ep2, "②")] : _num("e1", ep1, null)));
}
// 2026-11-20 「E確度」セル(td込み)。border＝各表の枠線。
function _elKakudoTd(s, border, pad) {
  return React.createElement("td", { style: { padding: pad || "1px 4px", textAlign: "center", whiteSpace: "nowrap", borderBottom: border, borderRight: border, width: "1%", verticalAlign: "middle" } }, _elKakudoCell(s));
}
// 「ライン」セル(td込み)。数値の左右余白を最小(2px)に。border=各表の枠線(borderBottom/borderRightに同値)。2026-07-18。
function _elLineCell(s, alpha, cutLine, border) {
  return React.createElement("td", { style: { padding: "1px 2px", textAlign: "center", whiteSpace: "nowrap", borderBottom: border, borderRight: border, width: "1%", verticalAlign: "middle" } }, _elLineInner(s, alpha, cutLine));
}
// 記録表「保有」セル内容: EP足〜手じまい足の保有時間（分＝足数・1分足換算）。時間かぶり判定(_elCollisionExcludedSet)のexitIdxと同基準（_elRideVals.exitD）。
// E成立v2のみ・それ以外は「—」。損切り手じまいは緑「切」を添える。2026-07-16 列追加。
function _elHoldMinNode(s, alpha, cutLine) {
  var v = _elRideVals(s, alpha, cutLine);
  if (!v) return React.createElement("span", { style: { color: "#ccc" } }, "—");
  // 2026-08-05 保有足の数え方を【建てた足も1本と数える】に修正（ユーザー指摘「OS1で撤退したら1分、OS2で撤退したら2分では？」）。
  // _elRideVals.exitD は EP足からの“距離”（EP足で手じまい＝0）なので、そのまま出すと1本ぶん少なかった。表示だけ+1する
  //   ＝exitD自体は時間かぶり判定など他のロジックが使っているので触らない。
  var m = v.exitD + 1;
  return React.createElement("span", { title: "建てた足〜手じまい足（" + v.lbl + (v.stoppedLoss ? "・損切" : v.stopped ? "・線接触で撤退" : "") + "）＝" + m + "本・1分足換算。建てた足も1本と数える（EP足で手じまい＝1分）", style: { display: "inline-flex", alignItems: "baseline", gap: 1, whiteSpace: "nowrap" } },
    React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#555", fontVariantNumeric: "tabular-nums" } }, m + "分"),
    v.stoppedLoss ? React.createElement("span", { style: { fontSize: 8, fontWeight: 800, color: "#1E8449" } }, "切") : null);
}
// EP行をH1/H2の固定表(_elHoldStackInner)と同じ桁で描く1行テーブル（2026-07-13 縦そろえ）。列幅 lbl22/e14/op10/hi26/ar10/wd26/s1 6/ac33/s2 6/pn78/cp10＝合計241で_elHoldStackInnerと一致。
// 結果マーカー(○/×/△)はH1/H2に合わせて末尾(pn列)に置く。miss/×見送りはnull（呼び側が従来のインラインEP行にフォールバック）。値の取り出し・描画は_epPnlCellと同一。
function _elEpAlignedRow(s, alpha, cutLine) {
  if (!s || alpha == null) return null;
  var j = _epIsV2(s) ? (function() { var r = _epResolve(s, alpha); return r ? r.judge : null; })() : (s.osVal != null && _elH2Miss(s, alpha) ? "miss" : "ok");
  if (j === "x" || j === "miss") return null;
  var res = _elDynResult(s, alpha, cutLine);
  if (res === "miss") return null;
  var eph = null, epc = null;
  if (_epIsV2(s)) { var _r2 = _epResolve(s, alpha); if (_r2 && _r2.ep) { eph = _r2.ep.h; epc = _r2.ep.c; } }
  else { eph = s.osVal != null ? Number(s.osVal) : null; epc = s.osConfVal != null ? (s.osConfSign === "-" ? -Number(s.osConfVal) : Number(s.osConfVal)) : null; }
  var pnl = _elDynPlanned(s, alpha, cutLine);
  var _high = eph != null ? React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", fontWeight: 700, color: _vcol(Math.abs(eph), eph >= 0) } }, (eph < 0 ? "↓" : "↑") + Math.abs(eph)) : React.createElement("span", { style: { color: "#ccc" } }, "—");
  var _acmp = null;
  if (epc != null) { var _ew = alpha - epc, _ewAbs = Math.abs(_ew); _acmp = _ew === 0 ? React.createElement("span", { style: { color: "#888" } }, _elAW() + "0") : React.createElement("span", { style: { fontVariantNumeric: "tabular-nums", color: _vcol(_ewAbs, _ew < 0), fontWeight: 700 } }, _elAW() + (_ew > 0 ? "↓" : "↑") + _ewAbs); }
  var _resEl = res === "ok" ? React.createElement("span", { style: { color: "#C0392B", fontWeight: 700 } }, "○")
    : res === "ng" ? React.createElement("span", { style: { color: "#1E8449", fontWeight: 700 } }, "×")
    : res === "draw" ? React.createElement("span", { style: { color: "#6B7280", fontWeight: 700 } }, "△")
    : null;
  var _pnlNode = (pnl != null)
    ? React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" } },
        _elHoldGradeBadge(_profitGradeFromPnl(pnl, 1)),
        React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(pnl) } }, _elPnlFmt(pnl)),   // 2026-11-20p OS・損益詳細は内訳を出さない（合計だけ）
        _resEl ? React.createElement("span", { style: { marginLeft: 3 } }, _resEl) : null)
    : React.createElement("span", { style: { color: "#ccc" } }, "—");
  var _sep = function(ch) { return React.createElement("span", { style: { color: "#ccc" } }, ch); };
  var _cc = function(k, node, ta, w) { return React.createElement("td", { key: k, style: { padding: "0 1px", whiteSpace: "nowrap", verticalAlign: "baseline", textAlign: ta || "center", width: w, overflow: "visible" } }, node != null ? node : null); };
  var _tbl = React.createElement("table", { style: { borderCollapse: "collapse", margin: 0, fontSize: 11, fontVariantNumeric: "tabular-nums", lineHeight: 1.5, tableLayout: "fixed", width: 241 } },
    React.createElement("tbody", null, React.createElement("tr", null,
      _cc("lbl", React.createElement("span", { style: { fontSize: 9, color: "#999", fontWeight: 700 } }, "EP"), "center", 22),
      _cc("e", null, "center", 14),
      _cc("op", null, "center", 10),
      _cc("hi", _high, "right", 26),
      _cc("ar", _sep("→"), "center", 10),
      _cc("wd", _epSignedNode(epc, "c"), "right", 26),
      _cc("s1", _sep("/"), "center", 6),
      _cc("ac", _acmp, "right", 33),
      _cc("s2", _sep("/"), "center", 6),
      _cc("pn", _pnlNode, "left", 78),
      _cc("cp", null, "center", 10))));
  return React.createElement("div", { style: { borderBottom: "1px solid #e0d8c8" } }, _tbl);
}
function _elDetailFlowStack(s, alpha, cutLine) {
  s = _elBView(s);   // 2026-11-20z4 Bは①のEP足を起点に並べる（EPの印・H1/H2は①の足・金額は足ごとの①＋②）
  if (_elEqSelf(s, alpha)) return React.createElement("div", { title: "指値同値＝未約定。以下は『もし約定していたら』の参考表示（合計には入っていません）", style: { opacity: 0.6 } }, _elFillEqLoose(function() { return _elDetailFlowStack(s, alpha, cutLine); }));
  // 2026-07-13 EP行をH1/H2と同じ桁にそろえる(_elEpAlignedRow)。miss/×見送りはnull→従来のインラインEP行にフォールバック。
  var _epRow = _elEpAlignedRow(s, alpha, cutLine) || React.createElement("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "flex-start", gap: 3, padding: "0 0 1px", borderBottom: "1px solid #e0d8c8", whiteSpace: "nowrap" } },
    React.createElement("span", { style: { fontSize: 9, color: "#999", fontWeight: 700, flexShrink: 0 } }, "EP"),
    _epPnlCell(s, alpha, cutLine));
  var _tdMiss = false;
  if (s && alpha != null) { if (_epIsV2(s)) { var _rT = _epResolve(s, alpha); _tdMiss = !!(_rT && _rT.judge === "miss"); } else _tdMiss = _elH2Miss(s, alpha); }
  var _hPart;
  if (_tdMiss) _hPart = React.createElement("div", { style: { color: "#ccc", padding: "1px 0" } }, "ー");
  else if (_epIsXSkip(s, alpha)) _hPart = React.createElement("div", { style: { display: "inline-flex", alignItems: "center", gap: 3, whiteSpace: "nowrap", opacity: 0.7, justifyContent: "flex-start" } },
    React.createElement("span", { style: { fontSize: 12, color: "#1E8449", fontWeight: 800 } }, "×"), _elHoldStackInner(_epAsTraded(s, alpha), alpha, cutLine));
  else _hPart = _elHoldStackInner(s, alpha, cutLine);
  // 2026-07-09: OS足取り(_epOsChainCell)を詳細損益セルの最上段に統合（旧・独立OS列を廃止＝案A）。EP行の上に点線区切りで重ねる。
  // 2026-07-09f: ブロック全体を左寄せ（中央寄せの左右余白を除去）＝幅stretch時の無駄な余白を減らす。フォントは通常サイズ(セル継承=11)に戻す（列に余白があるため縮小不要）。
  var _osTop = React.createElement("div", { style: { display: "flex", justifyContent: "flex-start", padding: "0 0 2px", marginBottom: 2, borderBottom: "1px dashed #d8cbb8", whiteSpace: "nowrap" } }, _epOsChainCell(s, alpha, cutLine));
  // 2026-07-13 「最高↑→決済↓」行(_elRideSummaryNode)は想定損益欄(_elRideMiniNode)に移設したため削除。
  return React.createElement("div", { style: { display: "inline-flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.3 } }, _osTop, _epRow, _hPart);
}
// 記録表の「想定損益」セル＋「OS・損益詳細」セル(colSpan2)の共通td枠(2026-07-14 系統2小抽出)。セル内容(_elHold2AmtNode/_elRideMiniNode/_elDetailFlowStack)は既に共有・td枠だけが各表で重複していたので集約。border/padは表ごとに異なる(app-02/06=_bb・"1px 3px"／app-04=#f0ede6・"4px 6px")ため引数化＝各呼出は従来と同一バイトを渡す。Fragmentなので<tr>内で従来の2td並びと同一DOM。
function _elPnlDetailCells(s, alpha, cutLine, border, pad1, pad2) {
  // 2026-07-16 「保有」td追加（EP〜手じまい保有時間・_elHoldMinNode）＝この共通セルを使う表（週明細/取引タブ/OSミニ明細）は自動で3セル構成になる。ヘッダー側thは各表で追加。
  return React.createElement(React.Fragment, null,
    React.createElement("td", { key: "pnl", style: { padding: pad1, textAlign: "center", fontSize: 11, whiteSpace: "nowrap", borderBottom: border, borderRight: border, background: "#FFFBF0" } }, _elHold2AmtNode(s, alpha, cutLine), _elRideMiniNode(s, alpha, cutLine)),
    React.createElement("td", { key: "dtl", colSpan: 2, style: { padding: pad2, textAlign: "left", fontSize: 11, borderBottom: border, borderRight: border, background: "#F8FBFE" } }, _elDetailFlowStack(s, alpha, cutLine)),
    React.createElement("td", { key: "hld", style: { padding: pad1, textAlign: "center", fontSize: 11, whiteSpace: "nowrap", borderBottom: border, borderRight: border } }, _elHoldMinNode(s, alpha, cutLine)));
}
// 明細の「想定損益」セル(1記録): その記録の手じまい(_elHoldFinalParts.main)をランク+額+（）内=△で表示＝集計の想定損益列と同基準。2026-07-10。
function _elHold2AmtNode(s, alpha, cutLine) {
  if (_elEqSelf(s, alpha)) return _elEqRefBox(_elFillEqLoose(function() { return _elHold2AmtNode(s, alpha, cutLine); }));   // 指値同値＝仮約定の金額を参考表示 2026-10-05
  var p = _elHoldFinalParts(s, alpha, cutLine);
  if (p.main == null) return (p.ref != null)
    ? React.createElement("span", { style: { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" } }, _elHold2RefSuffix(0, p.ref, 1))
    : React.createElement("span", { style: { color: "#ccc" } }, "—");
  var g = _profitGradeFromPnl(p.main, 1);
  var _bsp = _elBSplit(_elHoldFinalParts0, s, alpha, cutLine);   // 2026-11-20n Bは ①＋②＝合計 を縦に
  return _elRefBelow(React.createElement("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } },
    (g && !_bsp) ? _elHoldGradeBadge(g) : null,
    _bsp ? _elBSumNode(_bsp, "hissan", false, g ? _elHoldGradeBadge(g) : null, 11) :   /* 2026-11-20x 表は1件の額と同じ大きさ（合計も）・セルの中央に（ユーザー指示） */   /* 2026-11-20r 表もひっ算の形・①②を大きく（ユーザー指示） */ React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(p.main) } }, _elPnlFmt(p.main)),
    null), _elHold2RefSuffix(p.main, p.ref, p.ref != null ? 1 : 0));   // 2026-11-20 括弧の額は下に
}
// 2026-11-20 想定損益欄：括弧の額（参考）は金額の下に縦並び（ユーザー指示）。suffix が null なら main だけ。
function _elRefBelow(main, suffix) {
  if (!suffix) return main;
  return React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 1 } }, main, React.cloneElement(suffix, { style: Object.assign({}, suffix.props.style, { marginLeft: 0 }) }));
}
// 集計/早見表用: 「H１合計」td と「H２合計」td の2セル。集計表はH列を統合しない（2列のまま）。
function _elHoldSumTd2(sumH1, sumH2, tdStyle, refH2, refCnt, allMiss, refH1, refCntH1) {
  // allMiss=その集計が全記録E基準未達(全miss)→H1/H2とも「Q 0」表示・参考合計は出さない。
  var _f = function(v) { return allMiss ? _qZeroCell() : (v == null ? React.createElement("span", { style: { color: "#ccc" } }, "—") : React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(v) } }, _elPnlFmt(v))); };
  return [
    React.createElement("td", { key: "h1s", style: tdStyle }, _f(sumH1), allMiss ? null : _elHold2RefSuffix(sumH1, refH1, refCntH1)),
    React.createElement("td", { key: "h2s", style: tdStyle }, _f(sumH2), allMiss ? null : _elHold2RefSuffix(sumH2, refH2, refCnt))
  ];
}
// 2026-07-29 「損切り値ちょうどで約定していたら」の損失額（_elCapLossYen/_elCapNoteAmt/_elCapNote）を削除。
//   終値撤退方式（2026-07-27 cacf2f5）ではラインは撤退トリガーであって約定値ではないため、
//   −(損切り値×100)固定という理想値は起こり得ない仮定になった。表示自体は 1dfff48 で停止済みで、
//   残っていた集計（planCap/planCapSum/holdCapSum/hold2CapSum/_totPlanCap/_totHoldCap）も読み出しゼロだった。
//   実際の損切り額は撤退足の終値ベース＝_epHoldLadder.finalPnl / _elHoldFinalParts を使う。

function _elCalcStats(records, data, simResolve) {
  var _liveA = !!(data && data.charts);
  var total = records.length;
  var ok = 0, ng = 0, draw = 0, miss = 0;
  var win = 0, tri = 0, even = 0, loss = 0, stop = 0;
  var sumPnl = 0, sumPlanned = 0, sumMax = 0, sumHold = 0;
  var sumPnlRaw = 0, realHasShares = false;   // 2026-08-04 実現損益の実額合計（sumPnlは1000株換算）。バッジの_profitGradeFromPnlRealは実額スケールなのでこちらを渡す。
  var sumPlannedRef = 0, plannedRefCnt = 0;  // EP-OS△（△の確信度でエントリー）→ EP損益は（）内（参考）のみ・（）外は0（2026-06-16）
  var wins = [], losses = [];
  var plannedWins = [], plannedLosses = [];
  var maxWins = [], maxLosses = [];
  var holdHasData = false;
  var planHasStop = false, holdHasStop = false;
  var hYes = 0, hMid = 0, hNone = 0, hNo = 0;
  var sumHoldRef = 0, holdRefCnt = 0;  // 期待度×（参考扱い・合計対象外）のH1損益合計（合計欄でカッコ参考表示）
  var sumHold2 = 0, hold2HasData = false, hold2HasStop = false;
  var sumHold2Ref = 0, hold2RefCnt = 0;  // 期待度×（参考扱い・合計対象外）のH2損益合計（合計欄でカッコ参考表示）
  var h2Yes = 0, h2Mid = 0, h2None = 0, h2No = 0;
  records.forEach(function(r) {
    var s = r.signal;
    var _ai = _liveA ? (simResolve ? simResolve(r) : _elAlphaInfo(r, data)) : null;
    var _res = _liveA ? _elDynResult(s, _ai.alpha, _ai.cutLine) : s.result;
    if (_res === "ok") ok++;
    else if (_res === "ng") ng++;
    else if (_res === "draw") draw++;
    else if (_res === "miss") miss++;
    var _wb = _elWinBucket(s, _liveA ? _ai.alpha : null, _liveA ? _ai.cutLine : null);
    if (_wb === "win") win++; else if (_wb === "tri") tri++; else if (_wb === "even") even++; else if (_wb === "loss") loss++; else if (_wb === "stop") stop++;
    var _sh = Number(s.shares) > 0 ? Number(s.shares) : 0;
    var _per100 = function(v) { return _sh > 0 ? Math.round(v / _sh * _SN_KSH) : Math.round(v); };   // 2026-11-20s 1000株換算
    var pn = (r.item && r.item.pnl != null)
      ? Number(r.item.pnl)
      : _elSignedVal(r.signal.realizedPnl, r.signal.realizedPnlSign);
    if (pn != null) {
      var pnN = _per100(pn);
      sumPnlRaw += Math.round(pn);
      if (_sh > 0) realHasShares = true;
      sumPnl += pnN;
      if (pnN > 0) wins.push(pnN);
      else if (pnN < 0) losses.push(pnN);
    }
    var pp = _liveA ? _elDynPlanned(s, _ai.alpha, _ai.cutLine) : _elSignedVal(s.plannedPnl, s.plannedPnlSign);
    if (pp != null) {
      var ppN = _liveA ? Math.round(pp) : _per100(pp);
      if (_liveA && _epIsTriEntry(s, _ai.alpha)) {
        sumPlannedRef += ppN; plannedRefCnt++;  // EP-OS△ → （）外には入れず参考(ref)へ・（）外は0（H1/H2の△と同様）
      } else {
        sumPlanned += ppN;
        if (ppN > 0) plannedWins.push(ppN);
        else if (ppN < 0) plannedLosses.push(ppN);
        var _pStop = _liveA && _elPlanIsStop(s, _ai.alpha, _ai.cutLine);
        if (_pStop) planHasStop = true;
      }
    }
    var mp = _elSignedVal(s.maxPnl, s.maxPnlSign);
    if (mp != null) {
      var mpN = _per100(mp);
      sumMax += mpN;
      if (mpN > 0) maxWins.push(mpN);
      else if (mpN < 0) maxLosses.push(mpN);
    }
    var hp = _liveA ? _elDynHold(s, _ai.alpha, _ai.cutLine) : _elSignedVal(s.holdPnl, s.holdPnlSign);
    if (hp != null) {
      var hpN = _liveA ? Math.round(hp) : _per100(hp);
      // H結果損益(想定額キャップ): 想定が損切りの行は想定額(ppN)に置換し、本日/今週・明細の合計と統一。
      var _pStopH = _liveA && _elPlanIsStop(s, _ai.alpha, _ai.cutLine);
      var _hCapH = (_pStopH && ppN != null) ? ppN : hpN;
      var _hStop = _liveA && _elHoldIsStop(s, _ai.alpha, _ai.cutLine);
      var _hx1cs = _elH1ExpAt(s, _liveA ? _ai.alpha : null);   // 2026-07-06e
      if (_liveA && _epIsTriEntry(s, _ai.alpha)) {
        // EP△→H1も（）外0。○/△/損切り済は保有額を（）内（参考）へ・×/未設定は完全除外（1段下0を継承）。
        if (_hx1cs && _hx1cs !== "×") { sumHoldRef += _hCapH; holdRefCnt++; }
      } else {
        var _fbHcs = (_hx1cs !== "○");  // ○以外（×/△/損切り済/未設定）→想定額(EP損益)へフォールバック。未設定=×扱い
        if (_fbHcs && ppN != null) {
          sumHold += ppN; holdHasData = true;
          if ((_hx1cs === "△" || _hx1cs === "損切り済") && (_hCapH - ppN) !== 0) { sumHoldRef += (_hCapH - ppN); holdRefCnt++; }   // △/損切り済のみH1保有時との差を参考（×/未設定は無し・差0除外）
        } else {
          sumHold += _hCapH; holdHasData = true;        // ○ は本合計に算入
        }
      }
      if (_hStop) holdHasStop = true;
    }

    var _hc;
    if (!_liveA || hp == null) _hc = s.holdProfit;
    else if (_res === "miss" || _res === "draw") _hc = hp > 0 ? "yes" : hp < 0 ? "no" : "none";
    else if (pp == null) _hc = s.holdProfit;
    else if (pp > 0 && hp > 0) _hc = hp > pp ? "yes" : hp < pp ? "mid" : "none";
    else if (pp < 0 && hp < 0) _hc = "no";
    else if (pp > 0 && hp < 0) _hc = "no";
    else if (pp < 0 && hp > 0) _hc = "yes";
    else if (hp === 0) _hc = "none";
    else _hc = s.holdProfit;
    if (_hc === "yes") hYes++;
    else if (_hc === "mid") hMid++;
    else if (_hc === "none") hNone++;
    else if (_hc === "no") hNo++;

    // H2合計（結果損益）: _elHoldFinalParts で統一（損切り→想定額・非損切り○/△→_elDynHold2・非損切り×→参考）。本日/今週・明細・各集計表の合計を一致させる。
    var _h2t = _elHoldFinalParts(s, _liveA ? _ai.alpha : null, _liveA ? _ai.cutLine : 15);
    if (_h2t.main != null) { sumHold2 += (_liveA ? Math.round(_h2t.main) : _per100(_h2t.main)); hold2HasData = true; }
    if (_h2t.ref != null) { sumHold2Ref += (_liveA ? Math.round(_h2t.ref) : _per100(_h2t.ref)); hold2RefCnt++; }
    // H2期待度の勝敗分類（○/△のみ）と損切りキャップ集計は従来どおり。
    var _hx2cs = _elH2ExpAt(s, _liveA ? _ai.alpha : null);   // 2026-07-06e
    if ((_hx2cs === "○" || _hx2cs === "△") && _elHas2Data(s, _liveA ? _ai.alpha : null) && !_elH2Miss(s, _liveA ? _ai.alpha : null)) {
      var _h2 = _h2sig(s);
      var hp2 = _liveA ? _elDynHold2(s, _ai.alpha, _ai.cutLine) : _elSignedVal(_h2.holdPnl, _h2.holdPnlSign);
      if (hp2 != null) {
        var _h2Stop = _liveA && _elHoldIsStop2(s, _ai.alpha, _ai.cutLine);
        if (_h2Stop) hold2HasStop = true;
      }
      var _hc2;
      if (!_liveA || hp2 == null) _hc2 = _h2.holdProfit;
      else if (_res === "miss" || _res === "draw") _hc2 = hp2 > 0 ? "yes" : hp2 < 0 ? "no" : "none";
      else if (pp == null) _hc2 = _h2.holdProfit;
      else if (pp > 0 && hp2 > 0) _hc2 = hp2 > pp ? "yes" : hp2 < pp ? "mid" : "none";
      else if (pp < 0 && hp2 < 0) _hc2 = "no";
      else if (pp > 0 && hp2 < 0) _hc2 = "no";
      else if (pp < 0 && hp2 > 0) _hc2 = "yes";
      else if (hp2 === 0) _hc2 = "none";
      else _hc2 = _h2.holdProfit;
      if (_hc2 === "yes") h2Yes++;
      else if (_hc2 === "mid") h2Mid++;
      else if (_hc2 === "none") h2None++;
      else if (_hc2 === "no") h2No++;
    }
  });
  var winPct = (ok + ng) > 0 ? Math.round(ok / (ok + ng) * 100) : null;
  var avgWin = wins.length > 0 ? Math.round(wins.reduce(function(a, b) { return a + b; }, 0) / wins.length) : 0;
  var avgLoss = losses.length > 0 ? Math.round(losses.reduce(function(a, b) { return a + b; }, 0) / losses.length) : 0;
  var expected = null;
  if ((wins.length + losses.length) > 0) {
    var wR = wins.length / (wins.length + losses.length);
    expected = Math.round(wR * avgWin + (1 - wR) * avgLoss);
  }
  var expectedPlanned = null;
  if ((plannedWins.length + plannedLosses.length) > 0) {
    var pwR = plannedWins.length / (plannedWins.length + plannedLosses.length);
    var avgPW = plannedWins.length > 0 ? Math.round(plannedWins.reduce(function(a,b){return a+b;},0)/plannedWins.length) : 0;
    var avgPL = plannedLosses.length > 0 ? Math.round(plannedLosses.reduce(function(a,b){return a+b;},0)/plannedLosses.length) : 0;
    expectedPlanned = Math.round(pwR * avgPW + (1 - pwR) * avgPL);
  }
  var expectedMax = null;
  if ((maxWins.length + maxLosses.length) > 0) {
    var mwR = maxWins.length / (maxWins.length + maxLosses.length);
    var avgMW = maxWins.length > 0 ? Math.round(maxWins.reduce(function(a,b){return a+b;},0)/maxWins.length) : 0;
    var avgML = maxLosses.length > 0 ? Math.round(maxLosses.reduce(function(a,b){return a+b;},0)/maxLosses.length) : 0;
    expectedMax = Math.round(mwR * avgMW + (1 - mwR) * avgML);
  }
  return {
    total: total, ok: ok, ng: ng, draw: draw, miss: miss, winPct: winPct,
    reach: win + tri + even + loss + stop, win: win, tri: tri, even: even, loss: loss, stop: stop,
    avgWin: avgWin, avgLoss: avgLoss, expected: expected,
    sumPnl: sumPnl, sumPnlRaw: sumPnlRaw, realHasShares: realHasShares, sumPlanned: sumPlanned, sumMax: sumMax,
    sumPlannedRef: plannedRefCnt > 0 ? sumPlannedRef : null, plannedRefCnt: plannedRefCnt,
    expectedPlanned: expectedPlanned, expectedMax: expectedMax,
    sumHold: holdHasData ? sumHold : null,
    sumHoldRef: holdRefCnt > 0 ? sumHoldRef : null, holdRefCnt: holdRefCnt,
    planHasStop: planHasStop, holdHasStop: holdHasStop,
    hYes: hYes, hMid: hMid, hNone: hNone, hNo: hNo,
    holdResTotal: hYes + hMid + hNone + hNo,
    sumHold2: hold2HasData ? sumHold2 : null,
    sumHold2Ref: hold2RefCnt > 0 ? sumHold2Ref : null, hold2RefCnt: hold2RefCnt,
    hold2HasStop: hold2HasStop,
    h2Yes: h2Yes, h2Mid: h2Mid, h2None: h2None, h2No: h2No,
    hold2ResTotal: h2Yes + h2Mid + h2None + h2No
  };
}




// 損益(EP/H1/H2/最終)グレード（S〜G+の9段・D=0中心に対称。2026-08-05hに最上位A+→S・A-→Aへ改名したので±が付くのはG-/G+だけ）。enteredCount=0→Z(取引なし)。
function _profitGradeFromPnl(pnl, enteredCount) {
  // 2026-08-05g 境界を1円ずらした（ユーザー指示「Sは2501円〜にしてそれに合わせて全部ずらす」）。
  // 旧: A+=2500〜 / A-=2000〜2499 / B=1000〜1999 / C=1〜999 / E=-1〜-999 / F=-1000〜-1999 / G-=-2000〜-2499 / G+=-2500〜
  // キリのいい額（2500・2000・1000とその負数）が下のグレードに入る形で統一。プラス側とマイナス側は
  // 0を挟んで対称（Sが2501〜ならG+は-2501〜）。帯の幅は C/E が1円ぶん広がる以外そのまま。
  if (!enteredCount) return "Z";
  if (pnl >= 25001)  return "S";   // 2026-11-20s 1000株換算＝境目も10倍
  if (pnl >= 20001)  return "A";
  if (pnl >= 10001)  return "B";
  if (pnl >= 1)     return "C";
  if (pnl === 0)    return "D";
  if (pnl >= -10000) return "E";
  if (pnl >= -20000) return "F";
  if (pnl >= -25000) return "G-";
  return "G+";
}

// 実現損益グレード（損益スケールのちょうど10倍・S〜G+の9段）。enteredCount=0→Z。
function _profitGradeFromPnlReal(pnl, enteredCount) {
  // 2026-08-05g 通常スケールと同じ考え方で1円ずらした（Sは25001円〜）。通常のちょうど10倍を維持。
  if (!enteredCount) return "Z";
  if (pnl >= 25001)  return "S";
  if (pnl >= 20001)  return "A";
  if (pnl >= 10001)  return "B";
  if (pnl >= 1)      return "C";
  if (pnl === 0)     return "D";
  if (pnl >= -10000) return "E";
  if (pnl >= -20000) return "F";
  if (pnl >= -25000) return "G-";
  return "G+";
}
// ===== 月ごとの基礎取引株数 2026-08-12（ユーザー要望「その月の基礎取引株数でグレードを決める」）=====
// 保存は custom.baseShares = {"2026-08":600,...}（全端末同期）。**未設定の月は_SN_BASE_SHARES_DEF＝現状維持**。
// 1000株にしてあるのは、従来の_profitGradeFromPnlReal（通常スケールの10倍・S=25001円〜）と数字が完全に一致するから＝
// 株数を入れるまで見え方は1ミリも変わらない。入れた月だけしきい値が動く。
var _SN_BASE_SHARES_DEF = 1000;
function _snBaseShares(data, ym) {
  var m = data && data.custom ? data.custom.baseShares : null;
  var v = (m && ym) ? Number(m[ym]) : NaN;
  return (v > 0) ? v : _SN_BASE_SHARES_DEF;
}
// 記録1件ぶんの株数倍率（その記録の日付が属する月の基礎株数÷100）。
// ⚠️**記録ごとに引く**こと＝週が月をまたいでも各記録が自分の月の株数で換算される。週合計を後から1つの株数で割ると月境界で狂う。
function _snShareMul(data, date) { return _snBaseShares(data, (date || "").slice(0, 7)) / _SN_KSH; }   // 2026-11-20s 想定損益は1000株換算
// 「見送り」記録か 2026-08-12＝実エントリー4択のうち あり/スルー/要審議 のどれでもない既定状態（フォームの判定式と同じ）。
// 無エントリーだが合計損益・分析母数には仮想損益で算入される＝×見送り(_epIsXSkip・足の×宣言)とは別物。混同しないこと。
// 2026-10-18 見送り＋要審議の併用（signal.reviewSkip＝要審議に見送りも付いている）も見送りとして扱う＝見送り理由の表示・未達タグの対象。表示・集計の区分は要審議のまま。
function _snIsSkipRec(s, item) { return !!(s && !_elIsEntered(s, item) && s.passThrough !== true && (s.review !== true || s.reviewSkip === true) && !_elSelOutSkip(s)); }   // 選定外は見送りに数えない 2026-12-02
// ===== 見送り理由の2段構成 2026-08-18（ユーザー要望「選択肢＋詳細の2段に」）=====
// ①選択肢＝signal.skipReasons[]（複数選択可）／②詳細＝signal.skipMemo（文章・従来のまま）。
// 選択肢のマスターは data.custom.skipReasons（追加/改名/削除/並べ替え可・全端末同期）。既定は下の定数。
// ⚠️マスターを改名すると過去記録の skipReasons も一括追従する（フォームの _renameSkipR）。この定数は追従しないので、
//   ここに書いた名前で分岐する処理を足さないこと（名前一致で判定するコードを作らない）。
var _DEF_SKIP_REASONS = ["見逃し", "エントリー迷い", "市場見れず"];
// ===== スルーの理由（選択肢）2026-10-17（ユーザー要望「スルーの根拠を文章→選択肢に・追加/改名/並べ替え/削除」）=====
// ①選択肢＝signal.thruReasons[]（複数選択可）。マスターは data.custom.thruReasons（全端末同期）。既定は下の定数（ユーザー指定）。
// 旧 signal.thruMemo（文章）は入力欄を廃止＝既存記録の文章は表示だけ残す（フォーム・記録カード）。新規の記録には付かない。
var _DEF_THRU_REASONS = ["5分足確定足", "EMAの並び", "指標線支え"];
// 要審議の理由（選択肢）2026-10-17: スルーと同じ方式で signal.reviewReasons[]／マスター data.custom.reviewReasons（スルーとは別の一覧）。既定は空（ユーザー指定）。
//   旧 signal.reviewMemo（文章）は入力欄を廃止＝既存記録の文章は表示だけ残す。
//   既定 2026-10-17b（ユーザー指定）＝正当性・テクニカル不十分。⚠️custom.reviewReasons を一度でも保存した端末データ（追加/改名/削除/並べ替え）では既定は使われない。
var _DEF_REVIEW_REASONS = ["正当性", "テクニカル不十分"];
// 確定待ちの理由（選択肢）2026-10-19: signal.ceReasons[]／マスター data.custom.ceReasons。既定は下の定数（ユーザー指定）。
//   旧「5分足確定足」チェックの記録は移行(_migCeReasons1・app-01)でこの理由を付けて引き継ぐ。
var _DEF_CE_REASONS = ["5分足確定足"];
// 選択肢チップの共通部品（追加・改名・削除・ドラッグ並べ替え）2026-10-17。見送り理由のフォーム内実装と同じ操作感で、スルー理由に使う。
//   props: data, save, masterKey（custom のキー）, defaults, sigKey（signal のキー＝改名を過去記録へ一括追従）, value[], onChange(list), noun（表示名）
//   ⚠️改名は全 charts[*].signals[*][sigKey] にも反映（既存名への改名は統合）。削除は選択肢から外すだけ＝過去記録の名前は残り、フォームでは「（一覧外）」で出る。
function _SnReasonPicker(props) {
  var data = props.data, save = props.save, mk = props.masterKey, sk = props.sigKey, noun = props.noun || "理由";
  var value = props.value || [], onChange = props.onChange;
  var _u1 = useState(false), mgr = _u1[0], setMgr = _u1[1];
  var _u2 = useState(null), order = _u2[0], setOrder = _u2[1];
  var _u3 = useState(null), inp = _u3[0], setInp = _u3[1];
  var _u4 = useState(null), pop = _u4[0], setPop = _u4[1];   // 2026-11-20l 分足ポップアップを開いている理由（props.tfMap があるときだけ）
  var tfMap = props.tfMap || null, onTfPick = props.onTfPick;
  var _tfLbl = function(t) { var a = String(t || "").split(",").filter(Boolean); return a.length >= 2 ? "1分・5分" : a.length ? a[0] + "分" : ""; };
  var dragRef = useRef(null), movedRef = useRef(false), valRef = useRef("");
  var master = (data && data.custom && Array.isArray(data.custom[mk])) ? data.custom[mk] : props.defaults;
  var list = (order && order.list) ? order.list : master;
  var orphans = value.filter(function(x) { return x && list.indexOf(x) < 0; });
  var curOf = function(prev) { return (prev.custom && Array.isArray(prev.custom[mk])) ? prev.custom[mk] : props.defaults.slice(); };
  var setMaster = function(prev, arr) { var c = Object.assign({}, prev.custom || {}); c[mk] = arr; return Object.assign({}, prev, { custom: c }); };
  var add = function(nm) {
    nm = (nm || "").trim(); if (!nm) return;
    save(function(prev) { var cur = curOf(prev); return cur.indexOf(nm) >= 0 ? prev : setMaster(prev, cur.concat([nm])); });
    if (value.indexOf(nm) < 0) onChange(value.concat([nm]));   // 追加したものはこの記録で選択済みに
  };
  var del = function(nm) {
    save(function(prev) { return setMaster(prev, curOf(prev).filter(function(x) { return x !== nm; })); });
    onChange(value.filter(function(x) { return x !== nm; }));
  };
  var rename = function(oldNm, newNm) {
    newNm = (newNm || "").trim(); if (!newNm || newNm === oldNm) return;
    var dd = function(a) { return a.filter(function(x, i) { return x && a.indexOf(x) === i; }); };
    save(function(prev) {
      var nm = dd(curOf(prev).map(function(x) { return x === oldNm ? newNm : x; }));
      var charts = prev.charts || {}, nc = {};
      Object.keys(charts).forEach(function(ck) {
        var c = charts[ck];
        if (!c || !Array.isArray(c.signals)) { nc[ck] = c; return; }
        var ch = false;
        var sigs = c.signals.map(function(sg) {
          if (!sg || !Array.isArray(sg[sk]) || sg[sk].indexOf(oldNm) < 0) return sg;
          ch = true; var o = Object.assign({}, sg); o[sk] = dd(sg[sk].map(function(x) { return x === oldNm ? newNm : x; })); return o;
        });
        nc[ck] = ch ? Object.assign({}, c, { signals: sigs }) : c;
      });
      return Object.assign({}, setMaster(prev, nm), { charts: nc });
    });
    onChange(dd(value.map(function(x) { return x === oldNm ? newNm : x; })));
  };
  var optBtn = function(label, sel, onClick, dashed, title) {
    return React.createElement("button", { type: "button", onClick: onClick, title: title || null,
      style: { padding: "3px 9px", fontSize: 11, fontWeight: sel ? 800 : 600,
        border: sel ? "2px solid #1D4ED8" : (dashed ? "1px dashed #bbb" : "1px solid #ddd"),
        background: sel ? "#EFF6FF" : "#fff", color: sel ? "#1D4ED8" : "#666", borderRadius: 5, cursor: "pointer", lineHeight: 1.3 } }, label);
  };
  var attr = "data-rsnpk-" + mk;
  return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, marginBottom: 8 } },
    React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4 } },
      list.map(function(rsn) {
        var on = value.indexOf(rsn) >= 0, d0 = dragRef.current, dragging = !!(d0 && d0.started && d0.name === rsn);
        var pr = { key: rsn,
          onPointerDown: function(e) { dragRef.current = { name: rsn, sx: e.clientX, sy: e.clientY, started: false, list: null }; },
          onPointerMove: function(e) {
            var d = dragRef.current; if (!d || d.name !== rsn) return;
            if (!d.started) {
              if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 7) return;
              d.started = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e) {}
              d.list = master.slice(); movedRef.current = true; setOrder({ list: d.list.slice() }); return;
            }
            var el = document.elementFromPoint(e.clientX, e.clientY), chip = (el && el.closest) ? el.closest("[" + attr + "]") : null;
            if (!chip) return;
            var over = chip.getAttribute(attr); if (!over || over === d.name) return;
            var l = d.list.slice(), fi = l.indexOf(d.name), ti = l.indexOf(over); if (fi < 0 || ti < 0 || fi === ti) return;
            l.splice(fi, 1); l.splice(ti, 0, d.name); d.list = l; setOrder({ list: l.slice() });
          },
          onPointerUp: function() {
            var d = dragRef.current; dragRef.current = null;
            if (d && d.started && d.list) { var fin = d.list.slice(); save(function(prev) { return setMaster(prev, fin); }); setTimeout(function() { movedRef.current = false; }, 0); }
            setOrder(null);
          },
          onPointerCancel: function() { dragRef.current = null; movedRef.current = false; setOrder(null); },
          style: { display: "inline-flex", alignItems: "center", gap: 1, touchAction: "none", boxShadow: dragging ? "0 2px 8px rgba(0,0,0,0.3)" : null, transform: dragging ? "scale(1.06)" : null, opacity: dragging ? 0.9 : null } };
        pr[attr] = rsn;
        if (tfMap) pr.style = Object.assign({}, pr.style, { position: "relative" });
        var _tl = tfMap && on ? _tfLbl(tfMap[rsn]) : "";
        var _pk = function(t) { if (!on) onChange(value.concat([rsn])); if (onTfPick) onTfPick(rsn, t); setPop(null); };
        return React.createElement("span", pr,
          optBtn(tfMap && on ? (_tl ? rsn + "(" + _tl + ")" : React.createElement(React.Fragment, null, rsn, React.createElement("span", { style: { color: "#DC2626", fontSize: 10 } }, "(分足?)"))) : rsn, on, function() {
            if (movedRef.current) { movedRef.current = false; return; }   // ドラッグ直後のclickは選択に変換しない
            if (tfMap) { setPop(pop === rsn ? null : rsn); return; }   // 2026-11-20l 押すと分足の小さいポップアップ（ユーザー指示）
            onChange(on ? value.filter(function(x) { return x !== rsn; }) : value.concat([rsn]));
          }, false, null),
          (tfMap && pop === rsn) ? React.createElement(React.Fragment, null,
            React.createElement("div", { onClick: function() { setPop(null); }, style: { position: "fixed", inset: 0, zIndex: 60 } }),
            React.createElement("div", { onPointerDown: function(e) { e.stopPropagation(); }, style: { position: "absolute", top: "100%", left: 0, marginTop: 3, zIndex: 61, display: "flex", alignItems: "center", gap: 4, padding: "5px 6px", background: "#fff", border: "1px solid #67E8F9", borderRadius: 7, boxShadow: "0 3px 10px rgba(0,0,0,0.18)", whiteSpace: "nowrap" } },
              [["1", "1分足"], ["5", "5分足"], ["1,5", "両方"]].map(function(o) { var cur = on && String(tfMap[rsn] || "") === o[0];
                return React.createElement("button", { key: o[0], type: "button", onClick: function() { _pk(o[0]); },
                  style: { padding: "3px 9px", fontSize: 11, fontWeight: 800, borderRadius: 5, cursor: "pointer", border: "1px solid #0E7490", background: cur ? "#0E7490" : "#fff", color: cur ? "#fff" : "#0E7490" } }, o[1]); }),
              on ? React.createElement("button", { type: "button", onClick: function() { onChange(value.filter(function(x) { return x !== rsn; })); if (onTfPick) onTfPick(rsn, null); setPop(null); },
                style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, borderRadius: 5, cursor: "pointer", border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C" } }, "外す") : null)) : null,
          mgr ? React.createElement(React.Fragment, null,
            React.createElement("button", { type: "button", title: "この選択肢の名前を変更（過去の記録の" + noun + "も一括変更）", onClick: function() { if (movedRef.current) { movedRef.current = false; return; } valRef.current = rsn; setInp({ old: rsn, val: rsn }); }, style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #93C5FD", background: "#EFF6FF", color: "#1D4ED8", borderRadius: 4, cursor: "pointer" } }, "✎"),
            React.createElement("button", { type: "button", title: "この選択肢を削除（過去の記録に付いた" + noun + "はそのまま残ります）", onClick: function() { if (movedRef.current) { movedRef.current = false; return; } setInp(null); del(rsn); }, style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", borderRadius: 4, cursor: "pointer" } }, "×")
          ) : null);
      }),
      orphans.map(function(rsn) {
        return React.createElement(React.Fragment, { key: "o_" + rsn }, optBtn(rsn + "（一覧外）", true, function() { onChange(value.filter(function(x) { return x !== rsn; })); }, true, "選択肢の一覧には無い名前です（この記録に保存されています）。外すとこの記録から消えます"));
      }),
      React.createElement("button", { type: "button", title: noun + "の選択肢を追加（その場で入力・追加したものはこの記録にも選択されます）", onClick: function() {
        if (inp && inp.old == null) { setInp(null); return; }
        valRef.current = ""; setInp({ val: "" });
      }, style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, border: (inp && inp.old == null) ? "1px solid #0369A1" : "1px solid #ddd", background: (inp && inp.old == null) ? "#EFF6FF" : "#fff", color: "#0369A1", borderRadius: 5, cursor: "pointer" } }, "＋ 追加"),
      React.createElement("button", { type: "button", title: "選択肢の名前変更・削除モード（✎で改名・×で削除）。並べ替えはチップを長押しドラッグ", onClick: function() { setMgr(!mgr); setInp(null); }, style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, border: "1px solid " + (mgr ? "#B91C1C" : "#ddd"), background: mgr ? "#FEF2F2" : "#fff", color: mgr ? "#B91C1C" : "#888", borderRadius: 5, cursor: "pointer" } }, mgr ? "完了" : "✎ 編集")
    ),
    inp ? React.createElement("div", { style: { display: "flex", gap: 5, marginTop: 2, alignItems: "center", flexWrap: "wrap" } },
      inp.old != null ? React.createElement("span", { style: { fontSize: 10, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "『" + inp.old + "』を改名:") : null,
      React.createElement(FastInput, { type: "text", value: inp.val || "",
        onChange: function(v) { valRef.current = v; setInp(function(p) { return p ? Object.assign({}, p, { val: v }) : p; }); },
        placeholder: inp.old != null ? "新しい名前" : ("新しい" + noun + "の選択肢"),
        style: { flex: 1, minWidth: 120, padding: "6px 9px", fontSize: 12, border: "1px solid #93C5FD", borderRadius: 6, background: "#fff", boxSizing: "border-box" } }),
      React.createElement("button", { type: "button", onClick: function() {
        _fiFlushAll();
        var nm = (valRef.current || "").trim(); if (!nm) return;
        if (inp.old != null) rename(inp.old, nm); else add(nm);
        valRef.current = ""; setInp(null);
      }, style: { padding: "6px 14px", fontSize: 12, fontWeight: 700, background: "#0369A1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap" } }, inp.old != null ? "変更" : "追加"),
      React.createElement("button", { type: "button", onClick: function() { valRef.current = ""; setInp(null); }, style: { padding: "6px 10px", fontSize: 12, fontWeight: 700, background: "#fff", color: "#888", border: "1px solid #ddd", borderRadius: 6, cursor: "pointer" } }, "✕")
    ) : null);
}
// ===== 見送り理由の予約タグ「未達」 2026-08-24c（ユーザー要望）=====
// 「未達」＝α（EP）に到達しなかったという**事実**であって、見逃し等のようなユーザーの分類ではない。
// なので選択肢マスター(custom.skipReasons)には入れず、次のように扱う（ユーザー決定＝自動の固定タグ）:
//   ・未達の見送り記録に**自動で付く**／高値を直してEP到達に変わったら**自動で外れる**＝完全な派生値。
//   ・フォームでは選択済みの固定チップとして出し、**手では外せない**。
//   ・マスターに入れないので、改名・削除されて自動付与が名前を見失う余地が無い（追加/改名でこの名前は弾く）。
// ⚠️集計側(app-06)は skipReasons を _snSkipHasReason（理由あり/なしの判定）でしか見ておらず、理由別の内訳表は存在しない。
//   しかもその「理由なし」件数は _epReachedAt が真の記録しか数えない＝**未達記録は元から対象外**。
//   よってこのタグを足しても集計の数字は1つも動かない（効くのはフォーム・記録カードのバッジ・検索の3つ）。
var _EL_SKIP_MISS = "未達";
// その記録に「未達」タグが付くべきか＝見送り（あり/スルー/要審議のどれでもない）かつ 採用αに未到達。
// ⚠️_epOwnAlpha は difficulty 未設定でも 10 を返す＝αがnullになることは無いので、判定不能で漏れる記録は無い。
function _snSkipMissWant(s) {
  if (!s) return false;
  if (s.entered === true || s.passThrough === true || (s.review === true && s.reviewSkip !== true)) return false;   // 見送り＋要審議も見送りとして未達タグの対象 2026-10-18
  return !_epReachedAt(s, _epOwnAlpha(s));
}
// 保存する skipReasons を組み立てる（予約タグを先頭・重複除去）。フォームの保存と移行(_migSkipMissTag・app-01)の両方がこれを使う＝単一源。
function _snSkipReasonsWith(list, want) {
  var out = want ? [_EL_SKIP_MISS] : [];
  (list || []).forEach(function(x) { if (x && x !== _EL_SKIP_MISS && out.indexOf(x) < 0) out.push(x); });
  return out;
}
// 見送り記録に理由が入っているか＝単一源。**選択肢と詳細のどちらかがあれば「理由あり」**。
// ⚠️skipMemo だけを見てはいけない。2段構成の既定運用は「選択肢をタップするだけ・詳細は特殊な回だけ書く」なので、
//   従来どおり skipMemo だけで判定すると、ちゃんと分類してある記録が軒並み「未記入」に数えられる。
// 呼び出し元: EntryLogCard の赤字「見送り理由 未記入」(app-05)・記録帳の「理由なし」件数(app-06 skipNoMemo)。
function _snSkipHasReason(s) {
  if (!s) return false;
  if (Array.isArray(s.skipReasons) && s.skipReasons.filter(Boolean).length > 0) return true;
  return !!String(s.skipMemo || "").trim();
}
// 基礎取引株数スケールのグレード 2026-08-12: しきい値を「株数÷100」倍する。S〜G+の9段・enteredCount=0→Z。
// ⚠️境界は「キリのいい額は下のグレードに入る」（2026-08-05gの規約）を株数倍したもの＝600株なら S は **15001円〜**。
//   2501×6=15006 ではない。2501の「+1」は2500ちょうどをAに落とすためのオフセットなので、倍するのは2500の方＝2500×6+1。
//   こうすると shares=100 で_profitGradeFromPnl・shares=1000 で_profitGradeFromPnlReal と完全一致する（検算が効く）。
// 使用は月間・週間テーブル（app-06）だけ。アプリ全体の_profitGradeFromPnlRealは触っていない＝他画面の見え方は不変。
function _profitGradeFromPnlScaled(pnl, enteredCount, shares) {
  if (!enteredCount) return "Z";
  var m = (Number(shares) > 0 ? Number(shares) : _SN_BASE_SHARES_DEF) / 100;
  if (pnl >= 2500 * m + 1) return "S";
  if (pnl >= 2000 * m + 1) return "A";
  if (pnl >= 1000 * m + 1) return "B";
  if (pnl >= 1)            return "C";
  if (pnl === 0)           return "D";
  if (pnl >= -1000 * m)    return "E";
  if (pnl >= -2000 * m)    return "F";
  if (pnl >= -2500 * m)    return "G-";
  return "G+";
}
// 2026-08-05h 最上位を A+ → S に改名（A- → A も）。A- は legacy な A と配色が同じだったのでキーごと削除して A に寄せた。
//   「+/-」が付くのは G-/G+ だけになるが、Sを別格として際立たせる意図なので不揃いで正しい。
// 2026-08-05i 配色を総入れ替え（ユーザー指摘「AとBの色の違いが分かりづらい」「もっときれいな金色」）。
//   旧配色は隣接色のΔE(CIE76)が A/B=2.8・E/F=2.9・B/C=3.9 と、いずれも「ほぼ判別不能」の水準だった
//   （ΔE 2.3未満で見分けがつかない）。原因は利益側3段・損失側2段が全部ほぼ同じ淡さで、
//   明るさが単調に並んでいなかったこと。C→B→A と E→F→G-→G+ が段階的に濃くなる並びへ作り直した。
//   実測: 隣接背景ΔEの最小 2.8→8.4、文字コントラスト比の最小 3.8→4.6（WCAG AA 4.5をクリア）。
//   D(±0)は Z(取引なし) と背景ΔE 2.1 でほぼ同色だったため、少し濃い灰にして 7.6 まで離した。
// ※ 色を変えるときは必ず「隣接ΔE」と「文字コントラスト比」の両方を測ること。淡い色を並べると
//   個々はきれいでも隣同士が潰れる（旧配色がまさにこれ）。
// 2026-08-05u 補助行（数字の下に小さく添える「1日平均」「100株」等）の文字色の単一源。
//   ユーザー指摘「アプリ全体の話として、1日平均に関する文字が薄いのが気になる」。
//   旧 #94A3B8（slate-400）は白背景でコントラスト比 約2.9:1＝9pxの小さい字だと読み取りづらかった。
//   #475569（slate-600）は約7.4:1。太字の本数字（緑/橙/赤）とは色味も大きさも違うので、濃くしても主従は崩れない。
//   薄くしたくなったら #64748B（slate-500・約4.8:1）へ。**ここ1か所でapp-04/app-06の全箇所が変わる**。
var _EL_SUBNOTE_COL = "#475569";
// セル背景のヒートマップ色 2026-08-17h（ユーザー決定・案A+C）: 想定損益グレードに対応する**ごく淡い**背景。
// カレンダーを月単位で眺めたときに「どのあたりで稼いで、どのあたりで削られたか」が数字を読まずに分かるようにするため。
// ⚠️予定バー（決算=赤/SQ=緑/祝日=紫）の上に敷くので、彩度は _GRADE_STYLE より2段階以上落としてある。濃くするとバーの色と competing になる。
// Z（営業日なのに取引なし）は着色しない＝「記録が無い」ことを白で示す。
var _SN_HEAT = {
  "S": "#FFEDE8", "A": "#FFF2EE", "B": "#FFF6F3", "C": "#FFFAF8",
  "D": "#FAFAF8",
  "E": "#F8FCF9", "F": "#F3FAF5", "G-": "#EEF8F1", "G+": "#E9F6ED",
  "Z": null
};
var _GRADE_STYLE = {
  S: { bg: "#FADD78", color: "#5A3F00", border: "#D2A421" },   // 金（2026-08-05j 明るさ59→73へ薄く。ユーザー調整）
  A: { bg: "#F8A5A5", color: "#6E0D0D", border: "#EC8F8F" },   // 2026-08-05k 利益側を1段ずつ薄く（A=39→50・B=67→74・C=86→89）
  B: { bg: "#FFD5D5", color: "#A81C1C", border: "#F5B8B8" },
  C: { bg: "#FFEFEF", color: "#C22B2B", border: "#F9CFCF" },
  D: { bg: "#DFDFDF", color: "#3A3A3A", border: "#B5B5B5" },
  E: { bg: "#E6F5DA", color: "#3F7A1E", border: "#C2E3A8" },
  F: { bg: "#C4E6AE", color: "#2C6115", border: "#9BCF7E" },
  "G-": { bg: "#93CE79", color: "#17400C", border: "#6FB253" },
  "G+": { bg: "#62B24A", color: "#0A2A05", border: "#479130" },
  G: { bg: "#93CE79", color: "#17400C", border: "#6FB253" },   // legacy（G-に追随）
  Z: { bg: "#f5f4f0", color: "#888",    border: "#ddd" },
  Q: { bg: "#f5f4f0", color: "#888",    border: "#ddd" },
  DNF: { bg: "#f5f4f0", color: "#888",  border: "#ddd" }
};

var _GRADE_DESC = {
  S: "25001円~", A: "20001~25000円", B: "10001~20000円", C: "1~10000円",
  D: "0円", E: "-1~-10000円", F: "-10001~-20000円", "G-": "-20001~-25000円", "G+": "-25001円~",
  Z: "取引なし", DNF: "ノーシグナル"
};

var _GRADE_DESC_REAL = {
  S: "25001円~", A: "20001~25000円", B: "10001~20000円", C: "1~10000円",
  D: "0円", E: "-1~-10000円", F: "-10001~-20000円", "G-": "-20001~-25000円", "G+": "-25001円~",
  Z: "取引なし", DNF: "ノーシグナル"
};


function _qMissCell(size) {
  // E基準未達のEP損益欄は「ー」のみ表示（Qバッジは廃止 2026-06-13）。
  return React.createElement("span", { title: "E基準未達のため非表示", style: { color: "#888" } }, "ー");
}
// その集計行の全記録がE基準未達(全miss)の場合のセル表示「Ⓠ ー円」（Qをランク風に〇で囲む）。
// 全記録E基準未達（取引不成立）のセル。2026-07-23 QをZ（取引なし）に統合＝「Z ー円」。
// 2026-08-05l グレード凡例。**_GRADE_DESC / _GRADE_DESC_REAL から生成する**ので、
// しきい値を新たに二重持ちしない（既存の凡例はベタ書きが6か所あり、変更のたびに追随が要る）。
// 2026-08-05m 複数スケールを並べたとき列がずれたので、**「ラベル＋9段」を1つのgridに入れて縦ぞろえ**する。
//   行ごとに別のflexにすると、桁数の違い（2501~ と 25001~）でA以降のバッジが右へずれていく。
//   grid化すると各段が同じ列に入り、列幅は広い方（実現損益）に合わせて自動で決まる。
// rows = [{ label: "想定損益", real: false }, ...]。lowerOnly=trueで下限だけ出して幅を詰める。
// 置き場所が狭いので、レンジ全文はtitle属性へ入れてホバーで読めるようにしてある。
function _gradeLegendGrid(rows, opts) {
  var o = opts || {};
  var order = ["S", "A", "B", "C", "D", "E", "F", "G-", "G+"];
  var cells = [];
  (rows || []).forEach(function(r, ri) {
    cells.push(React.createElement("span", { key: "lb" + ri,
      style: { fontWeight: 700, color: "#6B6459", whiteSpace: "nowrap", paddingRight: 3 } }, r.label || ""));
    var desc = r.real ? _GRADE_DESC_REAL : _GRADE_DESC;
    order.forEach(function(g) {
      var gs = _GRADE_STYLE[g] || _GRADE_STYLE.Z;
      var full = desc[g] || "";
      // lowerOnly: 「2001~2500円」「2501円~」のどちらの書式でも下限だけ残す（円は落として桁を揃える）
      var txt = o.lowerOnly ? full.replace(/円/g, "").replace(/~.*$/, "~") : full;
      cells.push(React.createElement("span", { key: "c" + ri + "_" + g, title: g + "：" + full,
        style: { display: "inline-flex", alignItems: "center", gap: 2, whiteSpace: "nowrap" } },
        React.createElement("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center",
          width: 13, height: 13, borderRadius: "50%", background: gs.bg, color: gs.color,
          border: "1px solid " + gs.border, fontWeight: 800, fontSize: 8, flexShrink: 0 } }, g),
        React.createElement("span", null, txt)));
    });
  });
  return React.createElement("div", {
    style: Object.assign({ display: "inline-grid", gridTemplateColumns: "auto repeat(9, auto)",
      columnGap: 7, rowGap: 2, alignItems: "center", justifyItems: "start",
      fontSize: 9, color: "#8a8478", lineHeight: 1.3 }, o.style || {})
  }, cells);
}
function _qZeroCell(size) {
  var sz = size || 16;
  var gs = _GRADE_STYLE.Z;
  return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 2, whiteSpace: "nowrap" } },
    React.createElement("span", { title: "全記録がE基準未達＝取引不成立（取引なし扱い）",
      style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: sz, height: sz,
        borderRadius: "50%", background: gs.bg, color: gs.color, border: "1px solid " + gs.border,
        fontWeight: 800, fontSize: Math.round(sz * 0.6), flexShrink: 0 } }, "Z"),
    React.createElement("span", { style: { color: "#888", fontWeight: 700 } }, "ー円")
  );
}
// ノーシグナル用「DNF」ピル（2026-07-23）＝取引の土俵に無い日。丸バッジに3文字は入らないためピル。
function _dnfBadge(label) {
  return React.createElement("span", { title: label || "ノーシグナル（取引の土俵に無し）",
    style: { display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "1px 6px", borderRadius: 4,
      background: "#f5f4f0", color: "#888", border: "1px solid #ddd", fontWeight: 800, fontSize: 9.5, letterSpacing: "0.3px", whiteSpace: "nowrap", flexShrink: 0 } }, "DNF");
}
// 「取引」カテゴリタグ日のマーカー（早見表/損益データ表の想定損益欄で共用 2026-07-23）: ノーシグナル→DNFピル / それ以外(有効シグナルなし等)→Z（取引なし）丸バッジ。タグ名はtooltip。無ければnull。
//   2026-10-14: stock/date を渡すと CA で付けた「取引」タグ（_caTagsOf の trade）も見る。c が無くても CA タグだけで出せる。
function _elTradeTagMarker(c, stock, date) {
  var tags = (c && Array.isArray(c.chartShapeTags)) ? c.chartShapeTags.filter(function(t) { return t.indexOf("取引:") === 0; }) : [];
  if (stock && date) _caTagsOf(stock, date).forEach(function(t) { if (t.trade && tags.indexOf(t.s) < 0) tags.push(t.s); });
  if (!tags.length) return null;
  var names = tags.map(function(t) { return stripCat(t); });
  var title = names.join("・");
  if (names.indexOf("ノーシグナル") >= 0) return _dnfBadge(title);
  var gs = _GRADE_STYLE.Z;
  return React.createElement("span", { title: title,
    style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: "50%",
      background: gs.bg, color: gs.color, border: "1.5px solid " + gs.border, fontWeight: 800, fontSize: 10, flexShrink: 0 } }, "Z");
}
// 集計行が全miss(E基準未達)かを判定。recs各記録を行セルと同じαで _elDynResult し全て"miss"ならtrue。
function _elAllMissRow(recs, alphaOf, cutOf) {
  if (!recs || recs.length === 0) return false;
  for (var _i = 0; _i < recs.length; _i++) {
    var _r = recs[_i];
    if (_epIsXSkip(_r.signal, alphaOf(_r))) return false;  // ×見送りは参考値を持つ→「全miss(Q0)」扱いにしない
    if (_elDynResult(_r.signal, alphaOf(_r), cutOf(_r)) !== "miss") return false;
  }
  return true;
}
// _elCalcStats の結果から全miss(E基準未達)集計かを判定（statsの想定/H1/H2合計と同じαで算出済み）。
function _elStatAllMiss(st) { return !!st && st.total > 0 && st.miss === st.total; }

function _elCalcChartGrades(signals, alpha, cutLine, exclFn, itemOf) {
  // itemOf(signal)→取引アイテム 2026-08-17j。実現損益を _elRealPnlPair（item.pnl 優先）で出すために追加。
  // 省略時は従来どおり signal.realizedPnl だけを見る＝呼び出し側を直さなくても壊れない。
  var _fixedA = alpha != null;  // α固定指定。null=各記録の採用α値(signal.alphaVal)で実計算
  // exclFn(compat済signal)→true＝時間かぶり除外（良い方）＝金額もCntも全スキップ（早見表/カレンダーの呼び出し側で配線）2026-07-07
  var _c = (cutLine != null ? cutLine : 15);
  var realSum = 0, planSum = 0, holdSum = 0;
  var realCount = 0, planCount = 0, holdCount = 0;
  var planSumAB = 0, planCountAB = 0;
  var planHasStop = false, holdHasStop = false;
  var holdSumPlanCap = 0, holdSumPlanCapAB = 0, holdCountAB = 0;
  var holdRefSum = 0, holdRefCnt = 0;  // 期待度×・E×（参考扱い・H1本合計から除外）
  var hold2Sum = 0, hold2Count = 0, hold2RefSum = 0, hold2RefCnt = 0;
  var planRefSum = 0, planRefCnt = 0;  // E×（×見送り・EP本合計から除外）の参考EP損益
  var _missCnt = 0, _h2MissCnt = 0, _totCnt = 0;  // 全miss(E基準未達)判定用。_h2MissCnt=想定もH1も未達(_elH2Miss=ノートレード)の記録数
  var osVals = [], confVals = [], holdConfVals = [];
  // 合計額算入: includeInTotal===false の記録は合計/グレード/件数から除外（早見表の3セル等が使用）。2026-06-18
  (signals || []).filter(function(sig) { return _elInclTotal(sig); }).forEach(function(sig) {
    var s = _compatSignal(sig);
    // 2026-07-18g 要審議も早見表の合計/グレード/件数に算入（見送りと同じ・_elTotAccum:4236と同一規約）。旧＝ここでreturn除外
    if (exclFn && exclFn(s)) return;
    var _aSig = _fixedA ? alpha : (s.alphaVal != null && s.alphaVal !== "" ? Number(s.alphaVal) : _gradeAlpha(s.difficulty));
    var isAB = s.difficulty === "A" || s.difficulty === "B";
    _totCnt++;
    var _isX = _epIsXSkip(s, _aSig);  // E×（×見送り）→本合計に算入せず参考(ref)へ。allMiss判定からも除外。
    if (!_isX && _elDynResult(s, _aSig, _c) === "miss") _missCnt++;
    if (!_isX && _elH2Miss(s, _aSig)) _h2MissCnt++;
    var _cgIt = itemOf ? itemOf(s) : null;
    if (_elIsEntered(s, _cgIt)) {
      realCount++;
      var rv = _elRealPnlPair(s, _cgIt).real;
      if (rv != null) realSum += rv;
    }
    if (_isX) {
      // EP×（×見送り）→ EP/H1/H2とも完全に算入無し（参考にも入れない）。
    } else {
    var pv = _elDynPlanned(s, _aSig, _c);
    if (pv != null) {
      if (_epIsTriEntry(s, _aSig)) {
        planRefSum += pv; planRefCnt++;  // EP-OS△ → （）外には入れず参考(ref)へ・（）外は0（H1/H2の△と同様）
      } else {
        planSum += pv; planCount++;
        if (isAB) { planSumAB += pv; planCountAB++; }
        var _pStop = _elPlanIsStop(s, _aSig, _c);
        if (_pStop) planHasStop = true;
      }
    }
    var hv = _elDynHold(s, _aSig, _c);
    // 想定もH1もE基準未達(両miss=ノートレード)はEP損益が0なので、H1も0円扱いにして揃える（早見表で「—」でなく「0円」表示）。
    if (hv == null && _elH2Miss(s, _aSig)) hv = 0;
    if (hv != null) {
      var _hCapPlan = (_elPlanIsStop(s, _aSig, _c) && pv != null) ? pv : hv;
      var _hx1g = _elH1ExpAt(s, _aSig);   // 2026-07-06e
      if (_epIsTriEntry(s, _aSig)) {
        // EP△→H1も（）外0。○/△/損切り済は保有額を（）内（参考）へ・×/未設定は完全除外（1段下0を継承）。
        if (_hx1g && _hx1g !== "×") { holdRefSum += _hCapPlan; holdRefCnt++; }
      } else {
        holdSum += hv; holdCount++;
        var _hStop = _elHoldIsStop(s, _aSig, _c);
        if (_hStop) holdHasStop = true;
        // 結果損益: 想定が損切りの行は想定額にキャップ（損切を踏まえた値）。
        var _fbHcg = (_hx1g !== "○");  // ○以外（×/△/損切り済/未設定）→想定額(EP損益)へフォールバック。未設定=×扱い
        if (_fbHcg && pv != null) {
          holdSumPlanCap += pv;
          if (isAB) { holdSumPlanCapAB += pv; holdCountAB++; }
          if ((_hx1g === "△" || _hx1g === "損切り済") && (_hCapPlan - pv) !== 0) { holdRefSum += (_hCapPlan - pv); holdRefCnt++; }  // △/損切り済のみH1保有時との差を参考（×/未設定は無し・差0除外）
        } else {
          holdSumPlanCap += _hCapPlan;
          if (isAB) { holdSumPlanCapAB += _hCapPlan; holdCountAB++; }
        }
      }
    }
    var _h2tg = _elHoldFinalParts(s, _aSig, _c);  // 想定損切り→想定額(結果損益)、非損切り○/△→_elDynHold2、非損切り×→参考
    if (_h2tg.main != null) { hold2Sum += _h2tg.main; hold2Count++; }
    else if (_elH2Miss(s, _aSig)) { hold2Count++; }  // 両miss=ノートレードはH2も0円扱い（想定0と一致）
    if (_h2tg.ref != null) { hold2RefSum += _h2tg.ref; hold2RefCnt++; }
    }
    var _ovf = _elOsMaxFiltered(s, _aSig); if (_ovf != null) osVals.push(_ovf);  // OS値列＝OS1〜3の算入足の最高値（×/損切り済で打ち切り）2026-06-23
    var _cf = s.osConfVal != null ? (s.osConfSign === "-" ? -(Number(s.osConfVal)) : Number(s.osConfVal)) : null;
    if (_cf != null) confVals.push(_cf);
    if (s.holdOsConf != null) holdConfVals.push(Number(s.holdOsConf));
  });
  var _avg = function(a) { return a.length ? Math.round(a.reduce(function(x, y) { return x + y; }, 0) / a.length * 10) / 10 : null; };
  return {
    real:   _profitGradeFromPnlReal(realSum, realCount),
    plan:   _profitGradeFromPnl(planSum, planCount),
    hold:   _profitGradeFromPnl(holdSum, holdCount),
    planAB: planCountAB > 0 ? _profitGradeFromPnl(planSumAB, planCountAB) : null,
    planSumAB: planCountAB > 0 ? planSumAB : null,
    realSum: realCount > 0 ? realSum : null,
    planSum: planCount > 0 ? planSum : null,
    planRefSum: planRefCnt > 0 ? planRefSum : null, planRefCnt: planRefCnt,
    holdSum: holdCount > 0 ? holdSum : null,
    holdPlanCap: _profitGradeFromPnl(holdSumPlanCap, holdCount),
    holdSumPlanCap: holdCount > 0 ? holdSumPlanCap : null,
    holdRefSum: holdRefCnt > 0 ? holdRefSum : null, holdRefCnt: holdRefCnt,
    holdPlanCapAB: holdCountAB > 0 ? _profitGradeFromPnl(holdSumPlanCapAB, holdCountAB) : null,
    holdSumPlanCapAB: holdCountAB > 0 ? holdSumPlanCapAB : null,
    hold2Grade: hold2Count > 0 ? _profitGradeFromPnl(hold2Sum, hold2Count) : null,
    hold2Sum: hold2Count > 0 ? hold2Sum : null,
    hold2RefSum: hold2RefCnt > 0 ? hold2RefSum : null, hold2RefCnt: hold2RefCnt,
    planHasStop: planHasStop, holdHasStop: holdHasStop,
    allMiss: (_totCnt > 0 && _missCnt === _totCnt), allMissH: (_totCnt > 0 && _h2MissCnt === _totCnt),
    count: realCount,
    osAvg: _avg(osVals), confAvg: _avg(confVals), holdConfAvg: _avg(holdConfVals),
    alphaUsed: _fixedA ? alpha : null
  };
}


function _GradeBadges3(_p) {
  var grades = _p.grades; 
  var size = _p.size || 18;
  var smSize = size; 
  var _mkBadge = function(g, sz, border) {
    var gs = _GRADE_STYLE[g] || _GRADE_STYLE.Z;
    return React.createElement("span", { style: {
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: sz, height: sz, borderRadius: "50%",
      background: gs.bg, color: gs.color,
      border: (border || (sz >= 16 ? "1.5px" : "1px")) + " solid " + gs.border,
      fontWeight: 800, fontSize: Math.round(sz * 0.6), lineHeight: 1, flexShrink: 0
    } }, g);
  };
  var items = [
    { key: "real", label: "実", fullLabel: "実現損益",    abKey: null },
    { key: "plan", label: "単", fullLabel: "EP損益",    abKey: null },
    { key: "hold", label: "H",  fullLabel: "結果損益(H)", abKey: null }
  ];
  return React.createElement("div", {
    style: { display: "flex", gap: 3, alignItems: "center", flexWrap: "nowrap" }
  }, items.map(function(item) {
    var allGrade = grades[item.key];
    var gs = _GRADE_STYLE[allGrade] || _GRADE_STYLE.Z;
    var amtSum = grades[item.key + "Sum"];
    var amtTxt = amtSum != null ? ((amtSum > 0 ? "+" : "") + amtSum.toLocaleString() + "円") : "";
    
    if (item.abKey && allGrade !== "Z") {
      var abGrade = grades[item.abKey];
      var mainGrade = abGrade || "D"; 
      return React.createElement("div", {
        key: item.key,
        title: item.fullLabel + ": B以上=" + mainGrade + " / 全=" + allGrade + (amtTxt ? "\n" + amtTxt : ""),
        style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }
      },
        React.createElement("span", { style: { fontSize: 8, color: "#aaa", lineHeight: 1, fontWeight: 600 } }, item.label),
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 1 } },
          _mkBadge(mainGrade, size),
          React.createElement("span", { style: { fontSize: 7, color: "#bbb", lineHeight: 1 } }, "("),
          _mkBadge(allGrade, smSize),
          React.createElement("span", { style: { fontSize: 7, color: "#bbb", lineHeight: 1 } }, ")")
        )
      );
    }
    
    return React.createElement("div", {
      key: item.key,
      title: item.fullLabel + ": " + allGrade + " (" + (_GRADE_DESC[allGrade] || "") + ")" + (amtTxt ? "\n" + amtTxt : ""),
      style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }
    },
      React.createElement("span", { style: { fontSize: 8, color: "#aaa", lineHeight: 1, fontWeight: 600 } }, item.label),
      React.createElement("span", { style: {
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        width: size, height: size, borderRadius: "50%",
        background: gs.bg, color: gs.color,
        border: "1.5px solid " + gs.border,
        fontWeight: 800, fontSize: size * 0.6, lineHeight: 1
      } }, allGrade)
    );
  }));
}

function _elPnlPeriodFilter(records, period, from, to) {
  var today = todayStr();
  var now = new Date();
  if (period === "today") return records.filter(function(r) { return r.date === today; });
  if (period === "week") {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); 
    var ws = d.toISOString().slice(0, 10);
    return records.filter(function(r) { return r.date >= ws; });
  }
  if (period === "month") {
    return records.filter(function(r) { return r.date.slice(0, 7) === today.slice(0, 7); });
  }
  if (period === "year") {
    return records.filter(function(r) { return r.date.slice(0, 4) === today.slice(0, 4); });
  }
  if (period === "custom") {
    return records.filter(function(r) { return (!from || r.date >= from) && (!to || r.date <= to); });
  }
  return records; 
}
// ⚠️【使用禁止・2026-07-20iで呼び出し元ゼロ】新規に期間で絞るときは app-06 の _elPSelFilter(recs, sel)（年月週日カスケード選択）を使うこと。
// 【バグ】この関数はローカル深夜0時のDateに toISOString() をかけて日付文字列を作るため、UTCより東（日本=UTC+9）では窓が丸ごと1日前へずれる。
//   実測（2026-07-20 月曜・JST）: "1w" の境界が 月7/20〜金7/24 のつもりで 日7/19〜木7/23 になり、**金曜の記録が落ちて日曜が入っていた**。
//   "1m"/"3m"/"6m"/"1y" は cutoff に深夜0時ではなく「現在時刻」を入れているため、JSTでは朝9時より前に開くと境界が1日手前へずれる（開いた時刻で母数が変わる）。
//   修正するなら toISOString() をやめて getFullYear/getMonth/getDate のローカルgetterで組み立てる（_elBucketKey app-06:1274 と同じ流儀）。
// 直下の _elPnlPeriodFilter も同様に呼び出し元ゼロ。
function _elFilterPeriod(records, period) {
  if (period === "all") return records;
  var now = new Date();
  if (period === "1w") {
    var day = now.getDay();
    var diffToMon = day === 0 ? -6 : 1 - day;
    var mon = new Date(now);
    mon.setDate(mon.getDate() + diffToMon);
    mon.setHours(0, 0, 0, 0);
    var monStr = mon.toISOString().slice(0, 10);
    var fri = new Date(mon);
    fri.setDate(fri.getDate() + 4);
    var friStr = fri.toISOString().slice(0, 10);
    return records.filter(function(r) { return r.date >= monStr && r.date <= friStr; });
  }
  var cutoff = new Date(now);
  if (period === "1m") cutoff.setMonth(cutoff.getMonth() - 1);
  else if (period === "3m") cutoff.setMonth(cutoff.getMonth() - 3);
  else if (period === "6m") cutoff.setMonth(cutoff.getMonth() - 6);
  else if (period === "1y") cutoff.setFullYear(cutoff.getFullYear() - 1);
  else return records;
  var cutStr = cutoff.toISOString().slice(0, 10);
  return records.filter(function(r) { return r.date >= cutStr; });
}


function _elTagLabel(s) {
  if (s.tags && s.tags.length > 0) return s.tags[0];
  if (s.tag && s.tag !== "__custom__") return s.tag;
  if (s.isCustomTag) return s.customTagText || "(その他)";
  return "(未設定)";
}

// シグナル詳細（案A階層型 2026-07-06→3セクション化 2026-07-07c）: signal.sigDetail={シグナル名:{b:底抜け(単一),k:起点(単一),f:[その他特徴...](複数)}}（任意）。
// 候補マスターはcustom.sigDetails2={シグナル名:{b:[],k:[],f:[]}}（セクション別・migrateDataで旧custom.sigDetailsから複製シード・旧キーは旧端末互換のため凍結＝新コードは編集しない）。
// 後方互換: 旧記録は sigDetail[t]=文字列（単一）/フラット配列（複数）＝③その他特徴(f)として読む（ユーザー決定 2026-07-07）。
// _elSigDetailSec がセクション読み取りの正本・_elSigDetailList は全セクションをフラット配列へ正規化（詳細サブタブ等の従来読者用＝名前ベースの集計は不変）。
// 表示(_elTagDisp)は「タグ（底:X・起:Y・特徴名...）」。分析のグループ化(_elTagEntries)は素のタグ名のまま＝シグナル全体の集計・名寄せは不変。
// 2026-10-21 ①の表示名を「底抜け」→「基準ライン」に改称（ユーザー指示）。保存キー b・保存値は不変＝表示名だけ。
// 2026-10-29 ①は複数選択・選択必須（新規・編集とも・ユーザー決定）。保存は b＝1つ目（旧端末・旧コードの読み手用に文字列のまま）＋ bs＝全部（2つ以上のときだけ）。
//   読むときは _elSigDetailSec(...).bs（配列）を使う。bs[0]がbと食い違う（旧端末がbだけ書き換えた）ときは b だけを正とする。
//   分析は「選んだ各ラインに1件ずつ数える」（ユーザー決定）＝①別の行の件数合計は母数を超えることがある。
// 2026-10-29b ②起点も同様（ユーザー指示「②も同様に」）＝複数選択・必須。保存は k＝1つ目＋ ks＝全部（2つ以上のとき）。読み手は .ks。
// 2026-10-29f ②通過ライン（key p）を①と起点の間に新設（ユーザー要望）。番号は振り直し＝①基準ライン ②通過ライン ③起点 ④その他。
//   p は「押した順」の配列（上から通過した順）。「無し」（_EL_PASS_NONE）は他と排他。選択肢は起点と同じ共通リスト custom.sigKitenList。必須（新規・編集とも）。
//   直近＝通過ラインが「無し」だけ（間に通過ラインが無い）＝_elKitenNear。分析だけで使う（ユーザー決定）。
// 2026-10-29g 起点と通過ラインの位置を入れ替え（ユーザー指示）＝①基準ライン ②起点 ③通過ライン ④その他（寄り足ラインは①起点 ②通過ライン ③その他）。保存キーは不変。
// 2026-10-29k その他欄は廃止（ユーザー指示「その他欄は不要」）＝f をセクションから外す。寄り足ラインの「その他」（k）も出さない（ユーザー決定）。
//   過去記録の f（寄り足ラインは k）は記録に残す＝フォームは表示しないが状態に持ったまま保存し直す。表示・集計からは外す（ユーザー決定）。
var _EL_SIG_SECS = [{ key: "b", num: "①", name: "基準ライン", label: "① 基準ライン", multi: true, req: true }, { key: "k", num: "②", name: "起点", label: "② 起点", multi: true, req: true }, { key: "p", num: "③", name: "通過ライン", label: "③ 通過ライン", multi: true, req: true, ordered: true }];
var _EL_PASS_NONE = "無し";
var _EL_SEC_NUMS = ["①", "②", "③", "④", "⑤", "⑥"];
// 直近の判定（通過ラインから）: true＝直近（「無し」）／false＝直近以外（1本以上通過）／null＝未記入（旧記録）
function _elKitenNear(sec) { var p = (sec && sec.p) || []; if (!p.length) return null; return !p.some(function(x) { return x !== _EL_PASS_NONE; }); }
// セクション名はシグナルごとに変えられる 2026-09-28（ユーザー要望「シグナルによって詳細の内容が変わるようにしたい」）。
// 正本は custom.sigSecLabels = { <シグナル名>: { b:"区切りライン", k:"起点", f:"その他" } }。未設定のキーは上の既定に落ちる。
// ⚠️**セクションの数と key/multi は共通のまま**（記録側 sigDetail は {b,k,f} 固定なので、ここを可変にすると過去記録が読めなくなる）。変わるのは表示名だけ。
// ⚠️app-06 の詳細別集計は全シグナル横断の集計なので、シグナルが特定できない＝既定名のまま出る。
// 2026-10-29c シグナル別の段組み（ユーザー指示「寄り足ラインは①が起点、②がその他」）: sigSecLabels[tag] の追加キー
//   bName＝①の表示名（①固定名の例外・✎は出さないまま）／kReq:false＝②を任意に／fHide:true＝③を出さない。設定は app-01 の一回性 _migYoriSec1029。
function _elSigSecs(data, tag) {
  var m = (data && data.custom && data.custom.sigSecLabels) || null;
  var o = (m && tag) ? m[tag] : null;
  if (!o) return _EL_SIG_SECS;
  // detHide＝詳細そのものを出さない（確定足浮き残り・ユーザー指示 2026-11-01・app-01 _migDetHide1101）＝必須チェックも無し。過去記録の値は残す
  if (o.detHide) return [];
  // bHide＝①基準ラインを出さない（三角保ち合い崩れ・ユーザー指示 2026-10-31・app-01 _migBHide1031）
  var _l = _EL_SIG_SECS.filter(function(sc) { return !(sc.key === "f" && o.fHide) && !(sc.key === "k" && o.bName) && !(sc.key === "b" && o.bHide); }).map(function(sc) {   // ①が起点のシグナルの k（その他）は出さない 2026-10-29k
    var nm = sc.key === "b" ? o.bName : (sc.key === "p" ? null : o[sc.key]);   // 2026-10-21 ①は全シグナル共通で「基準ライン」に固定（ユーザー決定）＝sigSecLabels[tag].b は無視。例外は bName だけ。通過ラインも固定名
    nm = (nm == null) ? "" : String(nm).trim();
    var rq = (sc.key === "k" && o.kReq === false) ? false : sc.req;
    return { key: sc.key, name: nm || sc.name, multi: sc.multi, req: rq, ordered: sc.ordered };
  });
  // ①が基準ラインでないシグナル（寄り足ライン＝①起点）は 起点(b)→通過ライン(p)→その他(k) の並び＝通過ラインを b の直後へ（2026-10-29g）
  if (o.bName) { var _pi = -1, _bi = -1; _l.forEach(function(x, i) { if (x.key === "p") _pi = i; if (x.key === "b") _bi = i; }); if (_pi >= 0 && _bi >= 0 && _pi !== _bi + 1) { var _px = _l.splice(_pi, 1)[0]; _l.splice(_l.indexOf(_l.filter(function(x) { return x.key === "b"; })[0]) + 1, 0, _px); } }
  return _l.map(function(x, i) { x.num = _EL_SEC_NUMS[i]; x.label = x.num + " " + x.name; return x; });
}
// 起点の選択肢は全シグナル共通 2026-10-29e（ユーザー指示「起点欄の選択肢は浮き足連続OSのものに合わせて」・共通にする＝ユーザー決定）。
//   正本＝custom.sigKitenList。起点のセクションは通常②(k)、①の表示名が「起点」のシグナル（寄り足ライン）は①(b)＝_elKitenKey。
//   書き込みは _elKitenWrite だけ＝正本と全シグナルの sigDetails2[tag][起点キー] へ同じ並びを配る（app-06 等の読み手・旧端末はそのまま読める）。
//   読み手（記録フォーム・EPナビ）は正本があればそれを使う＝まだ sigDetails2 が無い新しいシグナルにも出る。
function _elKitenKey(custom, tag) { var o = custom && custom.sigSecLabels && custom.sigSecLabels[tag]; return (o && o.bName === "起点") ? "b" : "k"; }
function _elKitenWrite(c, list) {   // c＝書き換えてよい custom のコピー。返り値も c
  var _l = (list || []).filter(function(x, i, a) { return x && a.indexOf(x) === i; });
  c.sigKitenList = _l.slice();
  var all = Object.assign({}, c.sigDetails2 || {});
  Object.keys(all).concat(Array.isArray(c.signalTags) ? c.signalTags : []).concat(Array.isArray(c.provSignalTags) ? c.provSignalTags : []).forEach(function(t) {
    if (!t || typeof t !== "string") return;
    var cur = (all[t] && typeof all[t] === "object" && !Array.isArray(all[t])) ? all[t] : null;
    var base = cur ? Object.assign({}, cur, { b: (cur.b || []).slice(), k: (cur.k || []).slice(), f: (cur.f || []).slice() })
      : (function() { var s0 = ((c.sigDetails || {})[t] || []); s0 = Array.isArray(s0) ? s0 : []; return { b: s0.slice(), k: s0.slice(), f: s0.slice() }; })();
    base[_elKitenKey(c, t)] = _l.slice();
    all[t] = base;
  });
  c.sigDetails2 = all;
  return c;
}
// 起点の選択肢の改名を1記録の全シグナルへ（共通リストなので、どのシグナルの起点に付いていても追従）
function _elKitenRenameSig(custom, s, oldN, newN) {
  if (!s || !s.sigDetail || typeof s.sigDetail !== "object") return s;
  var ns = s;
  Object.keys(s.sigDetail).forEach(function(t) { ns = _elSigDetailRenameSig(ns, t, _elKitenKey(custom, t), oldN, newN); ns = _elSigDetailRenameSig(ns, t, "p", oldN, newN); });   // 通過ラインも同じリスト 2026-10-29f
  return ns;
}
function _elSigDetailSec(s, t) {
  var _v = (s && s.sigDetail && typeof s.sigDetail === "object") ? s.sigDetail[t] : null;
  if (_v == null) return { b: null, bs: [], p: [], k: null, ks: [], f: [] };
  if (typeof _v === "object" && !Array.isArray(_v)) {
    var _f = Array.isArray(_v.f) ? _v.f.filter(function(x) { return x; }) : (_v.f ? [_v.f] : []);
    var _arrOf = function(one, many) { var o = []; if (one && Array.isArray(many) && many[0] === one) many.forEach(function(x) { if (x && o.indexOf(x) < 0) o.push(x); }); else if (one) o = [one]; return o; };
    var _b = _v.b || null, _k = _v.k || null;
    var _p = []; if (Array.isArray(_v.p)) _v.p.forEach(function(x) { if (x && _p.indexOf(x) < 0) _p.push(x); });   // 通過ライン（押した順）2026-10-29f
    return { b: _b, bs: _arrOf(_b, _v.bs), p: _p, k: _k, ks: _arrOf(_k, _v.ks), f: _f };
  }
  if (Array.isArray(_v)) return { b: null, bs: [], p: [], k: null, ks: [], f: _v.filter(function(x) { return x; }) };
  return { b: null, bs: [], p: [], k: null, ks: [], f: [_v] };
}
function _elSigDetailList(s, t) {
  var _sec = _elSigDetailSec(s, t);
  var _out = [];
  _sec.bs.concat(_sec.p.filter(function(x) { return x !== _EL_PASS_NONE; })).concat(_sec.ks).forEach(function(x) { if (x && _out.indexOf(x) < 0) _out.push(x); });   // その他(f)は集計から外す 2026-10-29k
  return _out;
}
function _elSigDetailOf(s, t) { var _l = _elSigDetailList(s, t); return _l.length ? _l[0] : null; }   // 後方互換の単一値（先頭）
// セクション内の詳細名の改名を1記録へ適用（マスター改名の一括追従用）。secKey="f"は旧形式（文字列/フラット配列）も③として改名対象・対象外の記録は同一参照のまま返す。
// 1分足／5分足の段 2026-10-29h（ユーザー要望「選択肢は1・5分足それぞれの欄で選択する形に」）。
//   保存 sigDetail[シグナル].tf = { "1": {b:[],k:[],p:[],f:[]}, "5": {...} }（各セクション・分足ごとに選ぶ。同じ線を両方で選んでもよい）。
//   b/bs/k/ks/p/f は両分足の合併（旧端末・合併で読む既存の読み手用にそのまま書く）。分足の個別指定 bBar/kBar/pBar/fBar は廃止（新規保存では書かない）。
//   tf の無い旧記録は「その欄の分足（個別指定＞記録の分足欄 minBar＞1分）」で振り分けて読む＝_elSigDetailTf（ユーザー決定・データは書き換えない）。
//   分析は分けて数える（「1分:200EMA」「5分:200EMA」は別の行）・直近も分足ごと（ユーザー決定）。
var _EL_TFS = ["1", "5"];
function _elSigDetailTf(s, t) {
  var _u = function(a) { var o = []; (Array.isArray(a) ? a : []).forEach(function(x) { if (x && o.indexOf(x) < 0) o.push(x); }); return o; };
  var _v = (s && s.sigDetail && typeof s.sigDetail === "object") ? s.sigDetail[t] : null;
  var out = { "1": { b: [], k: [], p: [], f: [] }, "5": { b: [], k: [], p: [], f: [] } };
  if (_v && typeof _v === "object" && !Array.isArray(_v) && _v.tf && typeof _v.tf === "object") {
    _EL_TFS.forEach(function(tf) { var x = _v.tf[tf] || {}; out[tf] = { b: _u(x.b), k: _u(x.k), p: _u(x.p), f: _u(x.f) }; });
    return out;
  }
  if (_v == null) return out;
  var sec = _elSigDetailSec(s, t);
  var _mb = (s && Array.isArray(s.minBar) && s.minBar.length) ? s.minBar.map(String) : ["1"];
  var _barOf = function(k) { var bb = (_v && typeof _v === "object" && !Array.isArray(_v)) ? _v[k + "Bar"] : null; var a = (bb == null) ? [] : (Array.isArray(bb) ? bb : [bb]).map(String).filter(function(x) { return x === "1" || x === "5"; }); return a.length ? a : _mb; };
  [["b", sec.bs], ["k", sec.ks], ["p", sec.p], ["f", sec.f]].forEach(function(pr) {
    _barOf(pr[0]).forEach(function(tf) { if (out[tf]) out[tf][pr[0]] = pr[1].slice(); });
  });
  return out;
}
// 分足ごとの並びを1行の文字列に: 両分足が同じなら「1・5分:A・B」、違えば「1分:A 5分:B」（空の分足は出さない）。sep＝線のつなぎ（通過ラインは " → "）
function _elTfJoin(tfo, key, sep) {
  var a = (tfo && tfo["1"] && tfo["1"][key]) || [], b = (tfo && tfo["5"] && tfo["5"][key]) || [];
  sep = sep || "・";
  if (a.length && a.join("\u0000") === b.join("\u0000")) return "1・5分:" + a.join(sep);
  var o = []; if (a.length) o.push("1分:" + a.join(sep)); if (b.length) o.push("5分:" + b.join(sep));
  return o.join(" ");
}
// 2026-10-29j 基準ラインは1分・5分共通（ユーザー指示「基準ラインは1・5共通だから分けなくていい」）＝フォームは1行・tf に b を書かない・分析も分足を付けない。
//   ①が起点のシグナル（寄り足ライン＝_elKitenKey が "b"）の①は起点なので分けたまま。
function _elBShared(custom, tag) { return _elKitenKey(custom, tag) !== "b"; }
// 2026-10-29m 指標線底抜けだけ①基準ラインはどちらか一方の分足を選ぶ（ユーザー指示）＝sigSecLabels[tag].bTfOne（app-01 一回性 _migBTfOne1029 で設定・シグナル改名に追従）。
//   フォームは①の行に「1分／5分」の切替（どちらか1つ・必須）。保存は tf[選んだ分足].b ＋合併 b/bs。表示・分析は分足付き（_elBJoin・app-06）。
function _elBTfOne(custom, tag) { var o = custom && custom.sigSecLabels && custom.sigSecLabels[tag]; return !!(o && o.bTfOne); }
// ①の表示用: 記録の tf に b が入っていれば分足付き（寄り足ラインの起点）、無ければ合併を「・」でつなぐ
function _elBJoin(s, t) {
  var _v = (s && s.sigDetail && typeof s.sigDetail === "object") ? s.sigDetail[t] : null;
  var _tfHasB = !!(_v && typeof _v === "object" && _v.tf && ((_v.tf["1"] && (_v.tf["1"].b || []).length) || (_v.tf["5"] && (_v.tf["5"].b || []).length)));
  return _tfHasB ? _elTfJoin(_elSigDetailTf(s, t), "b") : _elSigDetailSec(s, t).bs.join("・");
}
// 起点の直近（分足ごと）2026-10-29h: tfSec＝_elSigDetailTf(...)[分足]
function _elKitenNearTf(tfSec) { return _elKitenNear(tfSec); }
function _elSigDetailRenameSig(s, t, secKey, oldN, newN) {   // 分足の段（tf）も追従 2026-10-29h
  var r = _elSigDetailRenameSig0(s, t, secKey, oldN, newN);
  var _v = (r && r.sigDetail && typeof r.sigDetail === "object") ? r.sigDetail[t] : null;
  if (!_v || typeof _v !== "object" || Array.isArray(_v) || !_v.tf || typeof _v.tf !== "object") return r;
  var _hit = false, _ntf = {};
  Object.keys(_v.tf).forEach(function(tf) {
    var x = _v.tf[tf] || {}, l = Array.isArray(x[secKey]) ? x[secKey] : [];
    if (l.indexOf(oldN) < 0) { _ntf[tf] = x; return; }
    _hit = true; var nl = []; l.forEach(function(y) { var z = (y === oldN) ? newN : y; if (z && nl.indexOf(z) < 0) nl.push(z); });
    var nx = Object.assign({}, x); nx[secKey] = nl; _ntf[tf] = nx;
  });
  if (!_hit) return r;
  var _nsd = Object.assign({}, r.sigDetail); _nsd[t] = Object.assign({}, _v, { tf: _ntf });
  return Object.assign({}, r, { sigDetail: _nsd });
}
function _elSigDetailRenameSig0(s, t, secKey, oldN, newN) {
  var _v = (s && s.sigDetail && typeof s.sigDetail === "object") ? s.sigDetail[t] : null;
  if (_v == null) return s;
  var _isObj = (typeof _v === "object" && !Array.isArray(_v));
  var _set = function(nv) { var _nsd = Object.assign({}, s.sigDetail); _nsd[t] = nv; return Object.assign({}, s, { sigDetail: _nsd }); };
  if (secKey === "f") {
    var _l = _isObj ? (Array.isArray(_v.f) ? _v.f : (_v.f ? [_v.f] : [])) : (Array.isArray(_v) ? _v : [_v]);
    if (_l.indexOf(oldN) < 0) return s;
    var _nl = []; _l.forEach(function(x) { var _y = (x === oldN) ? newN : x; if (_y && _nl.indexOf(_y) < 0) _nl.push(_y); });
    return _set(_isObj ? Object.assign({}, _v, { f: _nl }) : _nl);
  }
  if (secKey === "p") {   // 通過ライン（配列・押した順を保つ）2026-10-29f
    if (!_isObj || !Array.isArray(_v.p) || _v.p.indexOf(oldN) < 0) return s;
    var _np = []; _v.p.forEach(function(x) { var _y = (x === oldN) ? newN : x; if (_y && _np.indexOf(_y) < 0) _np.push(_y); });
    return _set(Object.assign({}, _v, { p: _np }));
  }
  var _mk = secKey + "s";   // ①②の複数選択（bs/ks）も追従 2026-10-29
  if ((secKey === "b" || secKey === "k") && _isObj && Array.isArray(_v[_mk])) {
    var _bs0 = _elSigDetailSec(s, t)[_mk];
    if (_bs0.indexOf(oldN) < 0) return s;
    var _nbs = []; _bs0.forEach(function(x) { var _y = (x === oldN) ? newN : x; if (_y && _nbs.indexOf(_y) < 0) _nbs.push(_y); });
    var _nvb = Object.assign({}, _v); _nvb[secKey] = _nbs[0] || null;
    if (_nbs.length >= 2) _nvb[_mk] = _nbs; else delete _nvb[_mk];
    return _set(_nvb);
  }
  if (!_isObj || _v[secKey] !== oldN) return s;
  var _nv = Object.assign({}, _v); _nv[secKey] = newN;
  return _set(_nv);
}
// ===== シグナル名マスター改名の全域追従（2026-07-07g・恒久版）=====
// oldNm→newNm を「旧名が保存される全箇所」へ一括適用した新しいdataを返す（改名UI＝EPナビ選択肢管理から呼ぶ。保存自体はsave側）。
// 改名先が既存名でも「統合」として実行（配列=和集合・単一値=新名側優先で欠けのみ補完）＝マスターだけ変わり過去記録が別シグナル扱いになる事故を防ぐ。
// 対象は migrateData の _migSignalRename2 と同一: 記録(tag/tagsのdedupe/sigDetailキー)・custom.signalTags/ukiSignalNames/ukiSignalName/sigDetails/sigDetails2・
// 出現欄メモ(apMemos「s|id|名前」キー)・手動出現(appearances[].name kind=signal)・EPナビ保存(epNavi[].tag)。
// 完全削除（マスターから外すだけ）は対象外＝過去記録の名前は従来どおり残す。変化のないchartsエントリは同一参照のまま（copy-on-write）。
function _elSignalRenameData(prev, oldNm, newNm) {
  if (!prev || !oldNm || !newNm || oldNm === newNm) return prev;
  var _nt = function(x) { return (typeof x === "string") ? x.normalize("NFC").trim() : x; };   // 照合はNFC+trim正規化＝記録保存(非trim)とマスター(trim済)の空白/全半角/合成文字差で改名がスルーされ旧名記録が残る事故を防ぐ 2026-07-10
  var _oldN = _nt(oldNm);
  var _rn = function(x) { return _nt(x) === _oldN ? newNm : x; };
  var _uniq = function(a) { var o = []; (a || []).forEach(function(x) { if (x && o.indexOf(x) < 0) o.push(x); }); return o; };
  var _rnList = function(arr) { return _uniq(arr.map(_rn)); };
  var _mergeArr = function(nw, od) { return _uniq([].concat(Array.isArray(nw) ? nw : [], Array.isArray(od) ? od : [])); };
  var _renameKey = function(m, mergeFn) {
    if (!m || typeof m !== "object") return m;
    var _ok = null; for (var _k in m) { if (m.hasOwnProperty(_k) && _nt(_k) === _oldN) { _ok = _k; break; } }
    if (_ok === null) return m;
    var n = Object.assign({}, m);
    n[newNm] = (n[newNm] !== undefined) ? mergeFn(n[newNm], n[_ok]) : n[_ok];
    if (_ok !== newNm) delete n[_ok];
    return n;
  };
  var _mergeSec = function(nw, od) { var n = (nw && typeof nw === "object") ? nw : {}, o = (od && typeof od === "object") ? od : {}; return { b: _mergeArr(n.b, o.b), k: _mergeArr(n.k, o.k), f: _mergeArr(n.f, o.f) }; };
  var _mergeRecSec = function(nw, od) {
    var n = (nw && typeof nw === "object") ? nw : {}, o = (od && typeof od === "object") ? od : {};
    var out = {};
    if (n.b || o.b) out.b = n.b || o.b;
    if (n.b ? Array.isArray(n.bs) : (o.b && Array.isArray(o.bs))) out.bs = (n.b ? n.bs : o.bs).slice();   // ①の複数選択 2026-10-29
    if (n.k || o.k) out.k = n.k || o.k;
    if (n.k ? Array.isArray(n.ks) : (o.k && Array.isArray(o.ks))) out.ks = (n.k ? n.ks : o.ks).slice();   // ②の複数選択 2026-10-29b
    var _pp = (Array.isArray(n.p) && n.p.length) ? n.p : (Array.isArray(o.p) ? o.p : []); if (_pp.length) out.p = _pp.slice();   // 通過ライン 2026-10-29f
    if (n.tf || o.tf) out.tf = n.tf || o.tf;   // 分足の段 2026-10-29h
    if (n.kAt || o.kAt) out.kAt = n.kAt || o.kAt;   // 起点の足の時刻・株価 2026-11-05
    if (n.pMan || o.pMan) out.pMan = n.pMan || o.pMan;   // 通過ラインを手で直した分足 2026-11-05
    var f = _mergeArr(Array.isArray(n.f) ? n.f : (n.f ? [n.f] : []), Array.isArray(o.f) ? o.f : (o.f ? [o.f] : []));
    if (f.length) out.f = f;
    return out;
  };
  var custom = Object.assign({}, prev.custom || {});
  if (Array.isArray(custom.signalTags)) custom.signalTags = _rnList(custom.signalTags);
  if (Array.isArray(custom.provSignalTags)) custom.provSignalTags = _rnList(custom.provSignalTags);   // 仮シグナルも改名に追従 2026-09-22
  if (Array.isArray(custom.ukiSignalNames)) custom.ukiSignalNames = _rnList(custom.ukiSignalNames);
  if (custom.ukiSignalName === oldNm) custom.ukiSignalName = newNm;
  custom.sigDetails = _renameKey(custom.sigDetails, _mergeArr);
  custom.sigDetails2 = _renameKey(custom.sigDetails2, _mergeSec);
  custom.sigSecLabels = _renameKey(custom.sigSecLabels, function(nw, od) { return Object.assign({}, od || {}, nw || {}); });   // セクション名もシグナル改名に追従 2026-09-28
  var charts = prev.charts || {}, nCharts = {};
  Object.keys(charts).forEach(function(ck) {
    var c = charts[ck];
    if (!c) { nCharts[ck] = c; return; }
    var nc = c, changed = false;
    var _own = function() { if (!changed) { nc = Object.assign({}, c); changed = true; } };
    var _sigHit = function(s) { return s && (_nt(s.tag) === _oldN || _nt(s.customTagText) === _oldN || (Array.isArray(s.tags) && s.tags.some(function(t) { return _nt(t) === _oldN; })) || (s.sigDetail && typeof s.sigDetail === "object" && Object.keys(s.sigDetail).some(function(dk) { return _nt(dk) === _oldN; }))); };
    if (Array.isArray(c.signals) && c.signals.some(_sigHit)) {
      _own();
      nc.signals = c.signals.map(function(s) {
        if (!s) return s;
        if (!_sigHit(s)) return s;
        var ns = Object.assign({}, s);
        if (_nt(ns.tag) === _oldN) ns.tag = newNm;
        if (_nt(ns.customTagText) === _oldN) ns.customTagText = newNm;
        if (Array.isArray(ns.tags)) ns.tags = _rnList(ns.tags);
        if (ns.sigDetail && typeof ns.sigDetail === "object") ns.sigDetail = _renameKey(Object.assign({}, ns.sigDetail), _mergeRecSec);
        if (ns.sigTf && typeof ns.sigTf === "object") ns.sigTf = _renameKey(Object.assign({}, ns.sigTf), function(nw, od) { return nw || od; });   // シグナルの分足 2026-11-22
        return ns;
      });
    }
    var _apKeyNm = function(k) { var p = k.split("|"); return (p[0] === "s" && p.length >= 3) ? p.slice(2).join("|") : null; };
    // apMemosキーの名前部は書込時にstripCat(名前)で保存される（app-02 _apSetAutoMemo）ため、比較/付け替えもstripCatで揃える。通常のシグナル名（コロン無し）ではstripCatは恒等でno-op。2026-07-08
    var _apOld = _nt((typeof stripCat === "function") ? stripCat(oldNm) : oldNm), _apNew = (typeof stripCat === "function") ? stripCat(newNm) : newNm;
    if (c.apMemos && typeof c.apMemos === "object" && Object.keys(c.apMemos).some(function(k) { return _nt(_apKeyNm(k)) === _apOld; })) {
      _own();
      var nm = {};
      Object.keys(c.apMemos).forEach(function(k) {
        var p = k.split("|");
        var k2 = (_nt(_apKeyNm(k)) === _apOld) ? (p[0] + "|" + p[1] + "|" + _apNew) : k;
        if (!(k2 in nm)) nm[k2] = c.apMemos[k];
      });
      nc.apMemos = nm;
    }
    if (Array.isArray(c.appearances) && c.appearances.some(function(ap) { return ap && ap.kind === "signal" && _nt(ap.name) === _oldN; })) {
      _own();
      nc.appearances = c.appearances.map(function(ap) { return (ap && ap.kind === "signal" && _nt(ap.name) === _oldN) ? Object.assign({}, ap, { name: newNm }) : ap; });
    }
    if (Array.isArray(c.epNavi) && c.epNavi.some(function(en) { return en && _nt(en.tag) === _oldN; })) {
      _own();
      nc.epNavi = c.epNavi.map(function(en) { return (en && _nt(en.tag) === _oldN) ? Object.assign({}, en, { tag: newNm }) : en; });
    }
    nCharts[ck] = nc;
  });
  return Object.assign({}, prev, { custom: custom, charts: nCharts });
}
function _elTagDisp(s, t) {
  var _sec = _elSigDetailSec(s, t);
  var _ps = [];
  if (_sec.bs.length) _ps.push("底:" + _sec.bs.join("・"));
  if (_sec.ks.length) _ps.push("起:" + _sec.ks.join("・"));
  return _ps.length ? t + "（" + _ps.join("・") + "）" : t;
}
// シグナルセルの2行表示（案B 2026-07-07）: 1行目=シグナル名、2行目=底X・起Y、3行目=③特徴。詳細が1つも無い記録は赤「詳細未選択」バッジで明示。_elTagDisp（1行括弧表記）の縦積み版で、明細表のシグナル欄に使う。
function _elSigCellNode(s, t, key, noB) {
  // 2026-07-09: 明細表のシグナル欄はシグナル名だけ表示（旧=底/起/特徴の詳細＋詳細未選択バッジも表示）。詳細はsigDetailに保持され分析側で使用。
  // 2026-07-09e: nowrapで1行固定（OS・損益詳細の幅圧縮で捻出した幅を使う）。
  // 2026-07-13: シグナル名の下に①底抜け(sigDetail[t].b)をプレーンで小さく表示（ユーザー「VWAPみたいにシンプルに」）。EPナビ早見カードの e.b 表示と同思想。旧記録(b無し)は名前だけ。
  var _b = noB ? null : _elBJoin(s, t);   // ①基準ラインは1・5分共通（2026-10-29j）。寄り足ラインの①起点は分足付き
  return React.createElement("div", { key: key, style: { whiteSpace: "nowrap" } },
    React.createElement("div", { style: { fontWeight: 700, color: "#334155", fontSize: 11 } }, t),
    _b ? React.createElement("div", { style: { fontSize: 9, fontWeight: 600, color: "#94A3B8", lineHeight: 1.15 } }, _b) : null);
}
// 明細表のシグナル欄（全タグ＋カスタムタグ＋未設定）を案Bの縦積みで返す共有部品。align=セル内の水平寄せ。
function _elSigCell(s, align, tfMode) {   // tfMode＝明細表（2026-11-20）: 基準ラインの種類はライン欄へ・名前の下に分足の札
  var _tags = (s.tags && s.tags.length > 0 ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : []));
  var _nodes = _tags.map(function(_t, _i) { return _elSigCellNode(s, _t, _i, tfMode); });
  if (s.isCustomTag) _nodes.push(React.createElement("div", { key: "cust", style: { fontWeight: 700, color: "#334155", fontSize: 11 } }, s.customTagText || "(その他)"));
  // タグ非設定でカテゴリ記録（日経/マクロ等・sigDetail概念なし）はプレーン表示（詳細未選択バッジは出さない）
  if (!_nodes.length && s.categories && s.categories.length) _nodes = s.categories.map(function(_c, _i) { return React.createElement("div", { key: "c" + _i, style: { fontWeight: 700, color: "#334155", fontSize: 11 } }, _c); });
  if (!_nodes.length) _nodes = [React.createElement("span", { key: "none", style: { color: "#94A3B8" } }, "(未設定)")];
  if (tfMode) { var _tb = _minBarTfBadge(s, align || "center"); if (_tb) _nodes = _nodes.concat([React.cloneElement(_tb, { key: "tf" })]); }
  else if (_nodes.length === 1 && _nodes[0].key === "none") return _nodes[0];
  return React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: align || "center", gap: 3 } }, _nodes);
}
function _elTagEntries(s) {
  var entries = [];
  var stdTags = s.tags && s.tags.length > 0 ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : []);
  stdTags.forEach(function(t) { entries.push({ key: t, label: t, isCustom: false }); });
  if (s.isCustomTag) entries.push({ key: "__c__" + (s.customTagText || "(空)"), label: s.customTagText || "(その他)", isCustom: true });
  if (entries.length === 0) entries.push({ key: "(未設定)", label: "(未設定)", isCustom: false });
  return entries;
}


function _elGetItemCandidates(data, date, stock) {
  var dd = (data.trades || {})[date];
  if (!dd || !Array.isArray(dd.items)) return [];
  if (!stock) return dd.items;
  return dd.items.filter(function(it) { return it.stock === stock; });
}


function _elSetItemSignalRef(save, date, itemId, signalId, stock) {
  save(function(prev) {
    var dd = (prev.trades || {})[date] || {};
    var items = (dd.items || []).map(function(it) {
      if (String(it.id) === String(itemId)) {
        return Object.assign({}, it, { signalId: signalId, signalStock: stock });
      }
      return it;
    });
    var nt = Object.assign({}, prev.trades || {});
    nt[date] = Object.assign({}, dd, { items: items });
    return Object.assign({}, prev, { trades: nt });
  });
}


function _elSaveSignal(save, stock, date, signal, isNew) {
  save(function(prev) {
    var charts = Object.assign({}, prev.charts || {});
    var ck = stock + "_" + date;
    var c = charts[ck] || { signals: [] };
    var signals = Array.isArray(c.signals) ? c.signals.slice() : [];
    if (isNew) {
      signals.push(signal);
    } else {
      var idx = signals.findIndex(function(s) { return s.id === signal.id; });
      if (idx >= 0) signals[idx] = signal;
      else signals.push(signal);
    }
    charts[ck] = Object.assign({}, c, { signals: signals });
    return Object.assign({}, prev, { charts: charts });
  });
}


// ===== 🗑 ごみ箱（消したエントリー記録を30日間保管）2026-11-17 ユーザー要望 =====
// data.trash = [{ id, kind:"sig", stock, date, at(消した時刻ms), sig(消す前の記録そのまま) }]。トップレベルのid付き配列＝3者統合(_m3)で端末間の追加・削除がそのまま伝わる。
// 30日を過ぎた分は追加・復元のたび／起動時(migrateData)に落とす。復元は新しいidで元の日・銘柄へ戻す（他端末の削除トムストーン _delSig で再び消されないように）。
var _TRASH_DAYS = 30;
function _trashLive(list, now) {
  var lim = (now || Date.now()) - _TRASH_DAYS * 86400000;
  return (Array.isArray(list) ? list : []).filter(function(t) { return t && t.sig && typeof t.at === "number" && t.at >= lim; });
}
function _trashDaysLeft(t, now) { return Math.max(0, Math.ceil((t.at + _TRASH_DAYS * 86400000 - (now || Date.now())) / 86400000)); }
// entries=[{stock,date,sig}] をごみ箱へ足した prev を返す（save の中で使う）
function _trashPush(prev, entries) {
  entries = (entries || []).filter(function(e) { return e && e.sig; });
  if (!entries.length) return prev;
  var now = Date.now(), cur = _trashLive(prev && prev.trash, now);
  entries.forEach(function(e, i) {
    cur.push({ id: "tr_" + now.toString(36) + "_" + i + "_" + Math.random().toString(36).slice(2, 7), kind: "sig", stock: e.stock, date: e.date, at: now, sig: e.sig });
  });
  return Object.assign({}, prev, { trash: cur });
}
// charts のキー（"銘柄_日付"）群から、中のエントリー記録をごみ箱用の entries にする（銘柄・日ごとの削除用）
function _trashEntriesOfCharts(charts, keys) {
  var out = [];
  (keys || []).forEach(function(ck) {
    var c = charts && charts[ck]; if (!c || !Array.isArray(c.signals)) return;
    var i = ck.lastIndexOf("_"); if (i < 0) return;
    var st = ck.slice(0, i), dt = ck.slice(i + 1);
    c.signals.forEach(function(sg) { if (sg) out.push({ stock: st, date: dt, sig: sg }); });
  });
  return out;
}
function _trashRestore(save, tid) {
  save(function(prev) {
    var list = Array.isArray(prev.trash) ? prev.trash : [];
    var t = null; list.forEach(function(x) { if (x && x.id === tid) t = x; });
    if (!t || !t.sig) return prev;
    var charts = Object.assign({}, prev.charts || {}), ck = t.stock + "_" + t.date;
    var c = Object.assign({}, charts[ck] || {});
    var sig = Object.assign({}, t.sig, { id: _sigId() });
    c.signals = (Array.isArray(c.signals) ? c.signals : []).concat([sig]);
    charts[ck] = c;
    var out = Object.assign({}, prev, { charts: charts, trash: _trashLive(list.filter(function(x) { return x !== t; })) });
    var pc = out.custom || {};
    if (Array.isArray(pc.stocks) && pc.stocks.length && t.stock && pc.stocks.indexOf(t.stock) < 0) out.custom = Object.assign({}, pc, { stocks: pc.stocks.concat([t.stock]) });   // 完全削除した銘柄の記録を戻したら銘柄も戻す
    return out;
  });
}
function _trashPurge(save, tid) {
  save(function(prev) { var list = Array.isArray(prev.trash) ? prev.trash : []; return Object.assign({}, prev, { trash: _trashLive(list.filter(function(x) { return !x || x.id !== tid; })) }); });
}
function _trashEmpty(save, filterFn) {
  save(function(prev) { var list = Array.isArray(prev.trash) ? prev.trash : []; return Object.assign({}, prev, { trash: filterFn ? _trashLive(list.filter(function(x) { return x && !filterFn(x); })) : [] }); });
}
// ごみ箱の一覧（設定の🗑ごみ箱タブ／日の記録一覧の下 で共用）。items＝表示するごみ箱の項目（新しく消した順に並べ替える）。
function _SnTrashList(props) {
  var data = props.data || {}, save = props.save, items = (props.items || []).slice().sort(function(a, b) { return b.at - a.at; });
  var now = Date.now();
  var _pad = function(n) { return (n < 10 ? "0" : "") + n; };
  var _dt = function(ms) { var d = new Date(ms); return (d.getMonth() + 1) + "/" + d.getDate() + " " + _pad(d.getHours()) + ":" + _pad(d.getMinutes()); };
  var _pnl = function(t) {
    try {
      var ai = _elAlphaInfo({ stock: t.stock, date: t.date, signal: t.sig }, data);
      var p = ai ? _elHoldFinalParts(t.sig, ai.alpha, ai.cutLine) : null;
      return p ? p.main : null;
    } catch (e) { return null; }
  };
  var th = function(x) { return React.createElement("th", { style: { padding: "4px 6px", fontSize: 10, color: "#9A9186", fontWeight: 700, borderBottom: "1px solid #E4DFD7", whiteSpace: "nowrap", textAlign: "left" } }, x); };
  var td = function(x, ex) { return React.createElement("td", { style: Object.assign({ padding: "4px 6px", fontSize: 11.5, whiteSpace: "nowrap", borderTop: "1px solid #f0ede8", fontVariantNumeric: "tabular-nums" }, ex || {}) }, x); };
  var btn = function(lbl, col, bg, fn, title) { return React.createElement("button", { type: "button", title: title || null, onClick: fn, style: { padding: "3px 10px", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: "1px solid " + col, background: bg, color: col, marginRight: 4, minHeight: IS_TOUCH ? 32 : 24 } }, lbl); };
  if (!items.length) return React.createElement("div", { style: { color: "#bbb", fontSize: 12, padding: "10px 0", textAlign: "center" } }, "ごみ箱は空です");
  return React.createElement("div", { style: { overflowX: "auto" } },
    React.createElement("table", { style: { borderCollapse: "collapse", width: "100%" } },
      React.createElement("thead", null, React.createElement("tr", null,
        props.hideWhere ? null : th("日付"), props.hideWhere ? null : th("銘柄"), th("時刻"), th("シグナル"), th("想定損益"), th("消した日時"), th("残り"), th(""))),
      React.createElement("tbody", null, items.map(function(t) {
        var pn = _pnl(t), left = _trashDaysLeft(t, now);
        return React.createElement("tr", { key: t.id },
          props.hideWhere ? null : td(t.date), props.hideWhere ? null : td(t.stock, { fontWeight: 700 }),
          td(t.sig.time || "—"), td(_elTagLabel(t.sig) || "—", { whiteSpace: "normal", minWidth: 90 }),
          td(React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(pn) } }, pn == null ? "—" : _elPnlFmt(Math.round(pn)))),
          td(_dt(t.at), { color: "#78716C" }),
          td(left + "日", { color: left <= 3 ? "#B45309" : "#78716C", fontWeight: left <= 3 ? 700 : 400 }),
          td(React.createElement("span", null,
            btn("↩ 復元", "#0E7490", "#ECFEFF", function() { _trashRestore(save, t.id); }, "元の日・銘柄の記録に戻します"),
            btn("完全に削除", "#B91C1C", "#fff", function() {
              window._snConfirm("この記録を完全に削除しますか？\n（ごみ箱から消え、戻せなくなります）").then(function(ok) { if (ok) _trashPurge(save, t.id); });
            }))));
      }))));
}
// 設定の「🗑 ごみ箱」タブ
function _SnTrashPanel(props) {
  var data = props.data || {}, save = props.save, items = _trashLive(data.trash);
  return React.createElement("div", null,
    React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 6 } },
      React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#444" } }, "🗑 ごみ箱（" + items.length + "件）"),
      items.length ? React.createElement("button", { type: "button", onClick: function() {
        window._snConfirm("ごみ箱を空にしますか？\n" + items.length + "件の記録が完全に削除され、戻せなくなります。").then(function(ok) { if (ok) _trashEmpty(save); });
      }, style: { padding: "4px 12px", fontSize: 11.5, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: "1px solid #B91C1C", background: "#FEF2F2", color: "#B91C1C" } }, "ごみ箱を空にする") : null),
    React.createElement("div", { style: { fontSize: 11, color: "#888", lineHeight: 1.6, marginBottom: 8 } },
      "消したエントリー記録（1件ずつの削除・銘柄の完全削除）は、ここに" + _TRASH_DAYS + "日間残ります。「復元」で元の日・銘柄の記録に戻ります。" + _TRASH_DAYS + "日を過ぎると自動で完全に消えます。どの端末からでも戻せます。"),
    React.createElement(_SnTrashList, { data: data, save: save, items: items }));
}
// 日の記録一覧の下：この日・この銘柄の消した記録（0件なら出さない・たたんで置く）
function _SnTrashDayBox(props) {
  var data = props.data || {}, items = _trashLive(data.trash).filter(function(t) { return t.stock === props.stock && t.date === props.date; });
  var _u = useState(false), open = _u[0], setOpen = _u[1];
  if (!items.length) return null;
  return React.createElement("div", { style: { marginTop: 8, padding: "6px 10px", background: "#FAFAF9", border: "1px dashed #D6D3D1", borderRadius: 8 } },
    React.createElement("button", { type: "button", onClick: function() { setOpen(!open); }, style: { border: "none", background: "transparent", cursor: "pointer", padding: 0, fontSize: 11.5, fontWeight: 700, color: "#78716C" } },
      (open ? "▾ " : "▸ ") + "🗑 消した記録 " + items.length + "件（" + _TRASH_DAYS + "日以内なら復元できます）"),
    open ? React.createElement("div", { style: { marginTop: 6 } }, React.createElement(_SnTrashList, { data: data, save: props.save, items: items, hideWhere: true })) : null);
}
function _elDeleteSignal(save, stock, date, signalId) {
  save(function(prev) {
    var charts = Object.assign({}, prev.charts || {});
    var ck = stock + "_" + date;
    var c = charts[ck];
    if (!c || !Array.isArray(c.signals)) return prev;
    var _gone = c.signals.filter(function(s) { return s && s.id === signalId; });   // 2026-11-17 ごみ箱へ
    var signals = c.signals.filter(function(s) { return s.id !== signalId; });
    // 削除トムストーン: 物理削除に加え削除idを_delSigに記録＝多端末同期で復活させない（[[project-scalping-signal-delete-resurrection]]）。2026-06-19
    var dels = Array.isArray(c._delSig) ? c._delSig.slice() : [];
    var _sid = String(signalId);
    if (dels.indexOf(_sid) < 0) dels.push(_sid);
    charts[ck] = Object.assign({}, c, { signals: signals, _delSig: dels });
    return _trashPush(Object.assign({}, prev, { charts: charts }), _gone.map(function(g) { return { stock: stock, date: date, sig: g }; }));
  });
}



function _toHankakuNum(s) {
  return String(s == null ? "" : s).replace(/[０-９]/g, function(c) {
    return String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
  }).replace(/[^0-9]/g, "");
}


function _toHankakuDecimal(s) {
  var str = String(s == null ? "" : s)
    .replace(/[０-９]/g, function(c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/[。．]/g, ".")
    .replace(/[^0-9.]/g, "");
  var parts = str.split(".");
  return parts.length > 1 ? parts[0] + "." + parts.slice(1).join("") : str;
}


var _lpState = null;
function _clearLpState() {
  if (_lpState) { clearTimeout(_lpState.to); if (_lpState.iv) clearInterval(_lpState.iv); _lpState = null; }
}
var _stepBtn = function(onInc, onDec) {
  var _bs = { flex: "1", padding: "0", border: "none", background: "transparent", cursor: "pointer", fontSize: 9, minWidth: 20, lineHeight: "1", display: "flex", alignItems: "center", justifyContent: "center", color: "#c0c0c0" };
  var _startLp = function(fn, e) {
    e.preventDefault();
    _clearLpState();
    fn();
    var _to = setTimeout(function() {
      if (_lpState) _lpState.iv = setInterval(fn, 80);
    }, 350);
    _lpState = { to: _to, iv: null };
    document.addEventListener("pointerup", _clearLpState, { once: true });
    document.addEventListener("pointercancel", _clearLpState, { once: true });
  };
  return React.createElement("div", { style: { display: "flex", flexDirection: "column", borderLeft: "1px solid #ebebeb", flexShrink: 0, background: "#fafafa" } },
    React.createElement("button", { type: "button", tabIndex: -1,
      onPointerDown: function(e) { _startLp(onInc, e); },
      style: Object.assign({}, _bs, { borderBottom: "1px solid #ebebeb" }) }, "▲"),
    React.createElement("button", { type: "button", tabIndex: -1,
      onPointerDown: function(e) { _startLp(onDec, e); },
      style: _bs }, "▼")
  );
};




function VirtualAlphaCalc(_ref_vac) {
  var sigsByStock = _ref_vac.sigsByStock;
  var cutLineByStock = _ref_vac.cutLineByStock || {};
  var stocks = Object.keys(sigsByStock);
  var _s1 = useState({}), _s1a = _slicedToArray(_s1, 2);
  var alphaByStock = _s1a[0], setAlphaByStock = _s1a[1];
  if (!stocks.length) return null;
  var calcResults = function(stock, aStr) {
    var alpha = Number(_toHankaku(aStr));
    if (aStr === "" || isNaN(alpha)) return null;
    var sigs = sigsByStock[stock] || [];
    var cutLine = Infinity;   // 2026-11-16 損切り撤去
    var planTotal = 0, resultTotal = 0, hasPlan = false, hasResult = false;
    sigs.forEach(function(d) {
      if (d.osVal == null) return;
      var _miss = alpha > d.osVal;

      if (!_miss) {
        if (d.osVal - alpha >= cutLine) { planTotal += -(d.osVal - alpha) * 100; hasPlan = true; }
        else if (d.conf != null) { planTotal += (alpha - d.conf) * 100; hasPlan = true; }
      }

      var _hhEnter = d.holdHighSign === "-" && d.holdHighVal != null && d.holdHighVal > alpha;
      if (!_miss || _hhEnter) {
        if (d.holdHighSign === "-" && d.holdHighVal != null && (d.holdHighVal - alpha) >= cutLine) {
          resultTotal += -((d.holdHighVal - alpha) * 100); hasResult = true;
        } else if (!_miss && d.osVal - alpha >= cutLine) {
          resultTotal += -(d.osVal - alpha) * 100; hasResult = true;
        } else if (d.holdOsConf != null) {
          resultTotal += (alpha + (alpha - d.holdOsConf)) * 100; hasResult = true;
        }
      }
    });
    return { plan: hasPlan ? Math.round(planTotal) : null, result: hasResult ? Math.round(resultTotal) : null };
  };
  var fmtAmt = _elPnlFmt;   // 共通化 2026-07-14: _elPnlFmt と同一実装（null→—）
  var amtCol = function(v) { return v == null ? "#aaa" : v > 0 ? "#C0392B" : v < 0 ? "#1E8449" : "#888"; };   // null→#aaa の独自色のため共通化対象外
  return React.createElement("div", {
    style: { marginTop: 8, padding: "6px 10px", borderRadius: 7, background: "#FFFBF0", border: "1px solid #FDE68A" }
  },
    React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#92400E", marginBottom: 6 } }, "α値シミュレーション"),
    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
      stocks.map(function(stock) {
        var aStr = alphaByStock[stock] || "10";
        var res = calcResults(stock, aStr);
        var plan = res ? res.plan : null, result = res ? res.result : null;
        return React.createElement("div", { key: stock, style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
          stocks.length > 1 && React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#92400E", minWidth: 48 } }, _stkLbl(stock)),
          React.createElement("span", { style: { fontSize: 11, color: "#666" } }, "α値"),
          React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 4, overflow: "hidden" } },
            React.createElement("input", {
              type: "text", inputMode: "numeric", min: "0", max: "50", step: "1", value: aStr,
              onChange: function(e) {
                var v = _toHankaku(e.target.value);
                if (v !== "") { var _vn = Number(v); if (!isNaN(_vn)) { if (_vn > 50) _vn = 50; if (_vn < 0) _vn = 0; v = String(_vn); } }
                setAlphaByStock(function(prev) { var n = Object.assign({}, prev); n[stock] = v; return n; });
              },
              placeholder: "0〜50",
              style: { width: 64, fontSize: 12, border: "none", outline: "none", background: "#fff", padding: "3px 6px", textAlign: "right", boxSizing: "border-box" }
            }),
            _stepBtn(
              function() { setAlphaByStock(function(prev) { var n = Object.assign({}, prev); n[stock] = String(Math.min(50, (parseFloat(prev[stock]||"5")||0) + 1)); return n; }); },
              function() { setAlphaByStock(function(prev) { var n = Object.assign({}, prev); n[stock] = String(Math.max(0, (parseFloat(prev[stock]||"5")||0) - 1)); return n; }); }
            )
          ),
          React.createElement("span", { style: { fontSize: 11, color: "#666" } }, "円"),
          React.createElement("span", { style: { fontSize: 10, color: "#888" } }, "→ 単独"),
          React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: amtCol(plan) } }, fmtAmt(plan)),
          React.createElement("span", { style: { fontSize: 10, color: "#888" } }, "結果"),
          React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: amtCol(result) } }, fmtAmt(result))
        );
      })
    )
  );
}




// VAP分析パネル（記録フォームとEPナビで共用）2026-10-19→2026-10-20 部品化。props: data, stock, tags[], vap（読み値・文字列可）, adj（今の補正）, onAdj(k)（★の補正を当てる）, excludeId（編集中の記録）
//   母数＝記録帳のVAP分析と同じ絞り（v2・合計算入・8/20以降でVAP入力済み・時間かぶり除外）。開いたときだけ計算する。
//   ★の行のボタンで補正をk円に（追加円数は各記録の読んだVAPからの差＝補正そのもの）。
function _VapAnaPanel(props) {
  var data = props.data;
  var _uo = useState(false), open = _uo[0], setOpen = _uo[1];
  var _us = useState("all"), scope = _us[0], setScope = _us[1];   // 2026-11-20f 対象は全記録だけ（ユーザー指示・切替は撤去）
  var _uf = useState("all"), fil = _uf[0], setFil = _uf[1];
  var _btn = React.createElement("button", { type: "button", onClick: function() { setOpen(!open); },
    style: { alignSelf: "flex-start", padding: "3px 12px", fontSize: 11, fontWeight: 700, borderRadius: 14, cursor: "pointer", border: "1px solid #DDD6FE", background: open ? "#5B21B6" : "#F5F3FF", color: open ? "#fff" : "#5B21B6" } },
    (open ? "▼" : "▶") + " 📐 VAP分析（±何円で損益最大か）");
  if (!open) return _btn;
  var _tagsNow = (props.tags || []).filter(Boolean);
  var _sigHit = function(s) { var tg = (Array.isArray(s.tags) && s.tags.length) ? s.tags : (s.tag ? [s.tag] : []); return tg.some(function(x) { return _tagsNow.indexOf(x) >= 0; }); };
  var _base = _elCollectAllSignals(data).filter(function(r) {
    return r && r.signal && (!props.excludeId || r.signal.id !== props.excludeId) && _epIsV2(r.signal) && _elInclTotal(r.signal) && _vapAnalysisOk(r) && !_elCollExcluded(data, r, null);
  });
  var _scopes = [["ss", "この銘柄×シグナル", function(r) { return r.stock === props.stock && _sigHit(r.signal); }],
    ["s", "この銘柄", function(r) { return r.stock === props.stock; }],
    ["g", "このシグナル（全銘柄）", function(r) { return _sigHit(r.signal); }],
    ["all", "全記録", function() { return true; }]];
  var _scF = (_scopes.filter(function(o) { return o[0] === scope; })[0] || _scopes[0])[2];
  var _recs = _base.filter(_scF);
  var _z = _recs.filter(function(r) { return _vapOf(r.signal) === 0; }).length, _nz = _recs.length - _z;
  var _ai2 = function(r) { return _elAlphaInfo(r, data); };
  var _pill = function(key, label, on, onClick, n) {
    return React.createElement("button", { key: key, type: "button", onClick: onClick,
      style: { padding: "3px 10px", fontSize: 10.5, fontWeight: 700, cursor: "pointer", border: "none", background: on ? "#5B21B6" : "#fff", color: on ? "#fff" : "#5B21B6", whiteSpace: "nowrap" } }, label + (n != null ? "（" + n + "）" : ""));
  };
  var _grp = function(children) { return React.createElement("span", { style: { display: "inline-flex", border: "1px solid #DDD6FE", borderRadius: 14, overflow: "hidden", flexWrap: "wrap" } }, children); };
  var _prevFil = _VAP_FIL, _board = null, _best = null;
  _VAP_FIL = fil;   // _vapBoardV2/_vapRowsOf の母数の絞り（記録帳の切替と同じ仕組み）＝計算の間だけ立てて戻す
  try {
    var _pool = _recs.filter(function(r) { return _vapPoolOk(r.signal); });
    if (_pool.length) { var _rr = _vapRowsOf(_pool, _ai2); _best = _rr.best || _rr.ref; _best = _best ? { k: _best.k, sum: _best.e.h2Sum, ref: !_rr.best } : null; }
    _board = (typeof _vapBoardV2 === "function") ? _vapBoardV2(_recs, _ai2, null) : null;
  } finally { _VAP_FIL = _prevFil; }
  var _cur = (props.vap !== "" && props.vap != null && !isNaN(Number(props.vap))) ? Number(props.vap) : null;
  // 2026-10-19 VAP補正の導入にともない「足す」は補正をk円にする（追加円数＝読み値からの差＝補正そのもの）。読み値は変えない。
  var _apply = (_best && _cur != null && _best.k !== (props.adj || 0)) ? _cur + _best.k : null;
  // props.inline＝横並びの行の中（記録フォームの補正の右）：ボタンだけ行に入れ、開いた中身は次の行いっぱいに出す（flexBasis 100%）2026-11-20f
  return React.createElement(props.inline ? React.Fragment : "div", props.inline ? null : { style: { display: "flex", flexDirection: "column", gap: 6 } },
    _btn,
    React.createElement("div", { style: { border: "1px solid #DDD6FE", borderRadius: 8, padding: "8px 10px", background: "#FCFBFF", display: "flex", flexDirection: "column", gap: 6, flexBasis: "100%", width: "100%", boxSizing: "border-box" } },
      React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" } },
        React.createElement("span", { style: { fontSize: 10.5, fontWeight: 700, color: "#5B21B6" } }, "対象：全記録（全銘柄・全シグナル）" + _base.length + "件"),
        _grp([["all", "全記録", _z + _nz], ["nz", "VAP≠0円のみ", _nz], ["z", "VAP＝0円のみ", _z]].map(function(o) { return _pill(o[0], o[1], fil === o[0], function() { setFil(o[0]); }, o[2]); }))),
      _best ? React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 11 } },
        React.createElement("span", { style: { fontWeight: 800, color: _best.ref ? "#94A3B8" : "#CA8A04" } }, "損益最大の追加 " + _vapKLabel(_best.k) + (_best.ref ? "（参考＝確定10件未満）" : " ★")),
        _best.sum != null ? React.createElement("span", { style: { fontWeight: 700, color: _elPnlColor(_best.sum) } }, "合計" + _elPnlFmt(Math.round(_best.sum))) : null,
        _apply != null ? React.createElement("button", { type: "button", onClick: function() { props.onAdj(_best.k); },
          title: "補正を " + _vapKLabel(_best.k) + " にする（読んだVAP値 " + _cur + "円 はそのまま）",
          style: { padding: "2px 10px", fontSize: 11, fontWeight: 800, borderRadius: 6, cursor: "pointer", border: "1px solid #CA8A04", background: "#FEF9C3", color: "#854D0E" } },
          "補正を" + _vapKLabel(_best.k) + "に → 採用VAP " + _apply + "円")
          : (_cur == null ? React.createElement("span", { style: { fontSize: 10, color: "#94A3B8" } }, "VAP値を入れると補正ボタンが出ます") : null)) : null,
      _board));
}
// ===== 📈 指標線の並び（CAの足データから自動）2026-11-05 =====
// ユーザー要望「SNで記録したら、その時のチャートの指標線の並び（上から）がわかるように・通過ラインは自動で・チャートは画像保存せずその場で描く」。
// データ源＝CA（Chart Annotator）が Firebase に同期している足データ（/chart-annotator-drafts-data/<id> の analysisData.bars_1m / bars_5m）。
//   各足 {t:"HH:MM", o,h,l,c,v, ema9,ema22,ema50,ema200, vwap}、1分足の vp＝[価格,出来高,価格,出来高…]（8/20以降）。
//   EMA は CA の画面と同じく前日チャートから連続計算する（CA computeEnhancedBars の移植＝_snlEnhance）。
// 決定事項（ユーザー・選択肢）:
//   ・並びの時点＝シグナルの1つ前の確定足（1分足＝記録時刻の1本前／5分足＝記録時刻を含む5分足の1本前）。1分足・5分足それぞれ。
//   ・EPライン＝水準線（levelPrice）。POC＝当日の寄りからその確定足までの1分足 vp（前引け11:30の足は除く＝CA と同じ）。
//   ・RN は並びには EPライン直上・直下の大RN（…00）・中RN（…50）だけ。
//   ・起点・基準ラインは手で選ぶ。起点の足の時刻（無しなら起点の株価も）を入力（新規は必須）。チャートの足をタップしても入る。
//   ・通過ライン＝起点と水準線の間にあった線を上から（値はシグナルの1つ前の確定足の値・起点の値は起点の足）＝起点/時刻/株価/水準線を変えたら自動で入る。
//     CA が無い日・「✎ 手で直す」では従来のチップで手入力。過去記録は開いただけでは書き換えない（自動と違えば知らせる）。
//   ・保存時、取れたら signal.lineSnap に並びを保存（分析用）。
var _SNL_KEYS = { "200EMA": "ema200", "50EMA": "ema50", "22EMA": "ema22", "9EMA": "ema9", "VWAP": "vwap" };
var _SNL_LINES = [["ema200", "200EMA", "#a855f7"], ["ema50", "50EMA", "#ff00ff"], ["ema22", "22EMA", "#ffa9ff"], ["ema9", "9EMA", "#ffffff"], ["vwap", "VWAP", "#ffff00"]];   // CA の配色（EMA200 は CA の #55017d だと黒地で見えないので少し明るく）
var _snlCache = {};   // "銘柄|日付" → Promise<{st,…}>
function _snlTm(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t == null ? "" : t).trim()); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function _snlHm(m) { return (m == null) ? "" : String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
function _snlR(x) { return (x == null || isNaN(x)) ? null : Math.round(x * 10) / 10; }
function _snlEnhance(bars, refBars) {   // CA computeEnhancedBars と同じ（前日最終EMAから当日EMAを連続計算・VWAPは当日のまま）
  if (!bars || !bars.length) return bars || [];
  if (!refBars || !refBars.length) return bars;
  var ks = ["ema9", "ema22", "ema50", "ema200"], last = { ema9: null, ema22: null, ema50: null, ema200: null };
  for (var i = refBars.length - 1; i >= 0; i--) { var rb = refBars[i]; ks.forEach(function(k) { if (last[k] == null && rb && rb[k] != null) last[k] = rb[k]; }); if (ks.every(function(k) { return last[k] != null; })) break; }
  if (ks.every(function(k) { return last[k] == null; })) return bars;
  var al = { ema9: 2 / 10, ema22: 2 / 23, ema50: 2 / 51, ema200: 2 / 201 }, prev = Object.assign({}, last);
  return bars.map(function(b) { var nb = Object.assign({}, b); ks.forEach(function(k) { if (prev[k] != null && b.c != null) { nb[k] = al[k] * b.c + (1 - al[k]) * prev[k]; prev[k] = nb[k]; } }); return nb; });
}
// CA の当日・前日チャートを読み、EMA を連続化した足を返す。{st:"ok",id,b1,b5} / {st:"none"|"err",msg}
function _snlLoad(stock, date, custom, force) {
  var key = stock + "|" + date;
  if (!force && _snlCache[key]) return _snlCache[key];
  var cfg = (typeof cfLoad === "function") ? cfLoad() : null;
  var p;
  if (!stock || !date) p = Promise.resolve({ st: "none", msg: "銘柄・日付が未入力" });
  else if (!cfg || !cfg.fbUrl) p = Promise.resolve({ st: "none", msg: "Firebase未設定" });
  else {
    var info = _caGetStockInfo(stock, custom);
    if (!info.caTicker && !info.code) p = Promise.resolve({ st: "none", msg: "この銘柄はCAの銘柄コード未設定" });
    else p = _caFetchMeta(cfg, !!force).then(function(meta) {
      var cur = _caFilterByStockDate(meta, info.caTicker, date, info.code)[0];
      if (!cur) return { st: "none", msg: "この日のCAチャートがありません" };
      var prev = _caFindPrevDraftMeta(meta, info.caTicker, date, info.code);
      return Promise.all([_caFetchDraftData(cfg, cur.id, !!force), prev ? _caFetchDraftData(cfg, prev.id) : Promise.resolve(null)]).then(function(r) {
        var a = r[0] && r[0].analysisData, pa = r[1] && r[1].analysisData;
        if (!a || !Array.isArray(a.bars_1m) || !a.bars_1m.length) return { st: "none", msg: "CAチャートに足データがありません" };
        return { st: "ok", id: cur.id, b1: _snlEnhance(a.bars_1m, pa && pa.bars_1m), b5: _snlEnhance(a.bars_5m || [], pa && pa.bars_5m) };
      });
    })["catch"](function(e) { delete _snlCache[key]; return { st: "err", msg: String((e && e.message) || e) }; });
  }
  _snlCache[key] = p;
  return p;
}
function _snlBars(ca, tf) { return (ca && ca.st === "ok") ? (tf === "5" ? ca.b5 : ca.b1) || [] : []; }
// 時刻 t を含む足の番号（5分足は t を含む5分足）。無ければ -1
function _snlIdxAt(bars, t, tf) {
  var m = _snlTm(t); if (m == null || !bars) return -1;
  if (tf === "5") m = m - (m % 5);
  for (var i = 0; i < bars.length; i++) if (_snlTm(bars[i].t) === m) return i;
  return -1;
}
function _snlSnapIdx(bars, sigTime, tf) { var i = _snlIdxAt(bars, sigTime, tf); return i > 0 ? i - 1 : -1; }   // シグナルの1つ前の確定足
function _snlPoc(b1, toTm) {   // 寄りから toTm（分）までの1分足 vp で一番出来た価格（11:30の足は除く＝CA CA_VP_POC_SKIP_TM）
  var map = {}, best = null, bv = 0;
  (b1 || []).forEach(function(b) { var m = _snlTm(b && b.t); if (m == null || m > toTm || m === 690) return; var a = b.vp; if (!Array.isArray(a)) return; for (var j = 0; j + 1 < a.length; j += 2) map[a[j]] = (map[a[j]] || 0) + a[j + 1]; });
  Object.keys(map).forEach(function(k) { if (map[k] > bv) { bv = map[k]; best = +k; } });
  return best;
}
function _snlVals(ca, tf, idx) {   // その足の各線の値（POC は寄りからその足の終わりまで）
  var bars = _snlBars(ca, tf), b = bars[idx]; if (!b) return null;
  var o = { t: b.t }; _SNL_LINES.forEach(function(L) { o[L[0]] = (b[L[0]] == null) ? null : b[L[0]]; });
  var m = _snlTm(b.t); o.poc = _snlPoc(ca.b1, tf === "5" ? m + 4 : m);
  return o;
}
function _snlNameVal(vals, name) { if (!vals) return null; if (name === "POC") return vals.poc; var k = _SNL_KEYS[name]; return k ? vals[k] : null; }
function _snlRnStep(name) { return name === "大RN" ? { s: 100, o: 0 } : (name === "中RN" ? { s: 100, o: 50 } : null); }
// 通過ラインの自動計算。kitenAt={t,p}。返り値 {ok,why} / {ok:true, list:[{n,v}], names:[], kp, snapT}
function _snlPassAuto(ca, tf, sigTime, level, kitenNames, kitenAt, names) {
  if (!ca || ca.st !== "ok") return { ok: false, why: "CAのチャートなし" };
  var bars = _snlBars(ca, tf), si = _snlSnapIdx(bars, sigTime, tf);
  if (si < 0) return { ok: false, why: "記録の時刻の足がCAにありません" };
  var lv = Number(level); if (level === "" || level == null || isNaN(lv)) return { ok: false, why: "基準ラインが未入力" };
  var kn = (kitenNames || []).filter(Boolean); if (!kn.length) return { ok: false, why: "起点が未選択" };
  var vals = _snlVals(ca, tf, si), kp = null;
  if (kn.indexOf(_EL_PASS_NONE) >= 0) {
    var _p = kitenAt && kitenAt.p; if (_p === "" || _p == null || isNaN(Number(_p))) return { ok: false, why: "起点の株価が未入力" };
    kp = Number(_p);
  } else {
    var ki = (kitenAt && kitenAt.t) ? _snlIdxAt(bars, kitenAt.t, tf) : -1;
    var kb = bars[ki >= 0 ? ki : si], kv = _snlVals(ca, tf, ki >= 0 ? ki : si);
    kn.forEach(function(n) {
      var st = _snlRnStep(n), v = null;
      if (st) { var ref = kb ? kb.l : null; if (ref != null) v = Math.round((ref - st.o) / st.s) * st.s + st.o; }
      else v = _snlNameVal(kv, n);
      if (v != null && (kp == null || v < kp)) kp = v;
    });
    if (kp == null) return { ok: false, why: "起点の線の値が取れません" };
  }
  var lo = Math.min(kp, lv), hi = Math.max(kp, lv), out = [];
  (names || []).forEach(function(n) {
    if (!n || n === _EL_PASS_NONE || kn.indexOf(n) >= 0) return;
    var st = _snlRnStep(n);
    if (st) { for (var x = Math.floor((lo - st.o) / st.s) * st.s + st.o; x < hi; x += st.s) { if (x > lo && x < hi && !(st.o === 50 && x % 100 === 0)) out.push({ n: n, v: x }); } return; }
    var v = _snlNameVal(vals, n); if (v != null && v > lo && v < hi) out.push({ n: n, v: v });
  });
  out.sort(function(a, b) { return b.v - a.v; });
  var nm = []; out.forEach(function(o) { if (nm.indexOf(o.n) < 0) nm.push(o.n); });
  return { ok: true, list: out, names: nm.length ? nm : [_EL_PASS_NONE], kp: kp, snapT: bars[si].t };
}
// 分析用の並び（シグナルの1つ前の確定足）。{t, v:{…}, order:[上から名前…（"EP"＝水準線）]}
function _snlSnap(ca, tf, sigTime, level) {
  var bars = _snlBars(ca, tf), si = _snlSnapIdx(bars, sigTime, tf), lv = Number(level);
  if (si < 0 || level === "" || level == null || isNaN(lv)) return null;
  var vals = _snlVals(ca, tf, si), it = [], v = {};
  _SNL_LINES.forEach(function(L) { if (vals[L[0]] != null) { it.push({ n: L[1], v: vals[L[0]] }); v[L[0]] = _snlR(vals[L[0]]); } });
  if (vals.poc != null) { it.push({ n: "POC", v: vals.poc }); v.poc = vals.poc; }
  var rn = { bigUp: Math.floor(lv / 100) * 100 + 100, bigDn: Math.ceil(lv / 100) * 100 - 100, midUp: null, midDn: null };
  var mu = Math.floor((lv - 50) / 100) * 100 + 50; if (mu <= lv) mu += 100; rn.midUp = mu; var md = mu - 100; if (md >= lv) md -= 100; rn.midDn = md;
  it.push({ n: "大RN", v: rn.bigUp }, { n: "大RN", v: rn.bigDn }, { n: "中RN", v: rn.midUp }, { n: "中RN", v: rn.midDn }, { n: "EP", v: lv, ep: true });
  it.sort(function(a, b) { return (b.v - a.v) || (a.ep ? 1 : (b.ep ? -1 : 0)); });
  var c = bars[si];
  return { t: c.t, c: c.c, lv: lv, v: v, rn: rn, order: it.map(function(o) { return o.n; }) };
}
// ミニチャート（CA 風・黒地・ローソク＋EMA/VWAP＋水準線＋シグナル位置）。画像は保存しない＝毎回 canvas に描く（Firebase 容量を使わない）。
//   props: bars, sigIdx, level, kitenT, kitenP, passVals:[値], tf, w, h, onPick(bar)
function _SnLineChart(_p) {
  var ref = useRef(null);
  var bars = _p.bars || [], si = _p.sigIdx, W = _p.w || 320, H = _p.h || 210, tf = _p.tf, nB = bars.length;
  // 表示範囲（ホイール＝カーソル位置中心で拡大縮小・ドラッグ＝左右・2本指ピンチ）。null＝初期（前後10本）
  var _vw = useState(null), view = _vw[0], setView = _vw[1];
  useEffect(function() { setView(null); }, [bars, si]);
  // 2026-11-17 ユーザー指示「クリック以外の動作は、一度チャートをクリックしてから」: ホイール・ドラッグ・ピンチは、チャートを1回クリック（タップ）して
  //   動かせる状態(active)になってから効く。チャートの外を押すと解除。足のタップ（起点の足の入力）はいつでも効く。動かせない間のホイールはページのスクロールに回す。
  var _acS = useState(false), active = _acS[0], setActive = _acS[1];
  var acRef = useRef(false); acRef.current = active;
  useEffect(function() {
    if (!active) return;
    var off = function(e) { if (ref.current && e.target !== ref.current) setActive(false); };
    document.addEventListener("pointerdown", off, true);
    return function() { document.removeEventListener("pointerdown", off, true); };
  }, [active]);
  var from = view ? view.f : Math.max(0, si - 10), to = view ? view.t : Math.min(nB - 1, si + 10);
  var padL = 4, padR = 46, padT = 6, padB = 16, cw = (W - padL - padR) / Math.max(1, to - from + 1);
  var stRef = useRef({}); stRef.current = { from: from, to: to, n: nB };
  var gRef = useRef({ pts: {}, moved: false });
  var _cx = function(clientX) { var cv = ref.current; if (!cv) return 0; var r = cv.getBoundingClientRect(); return (clientX - r.left) * (W / Math.max(1, r.width)); };
  var _setSpan = function(f0, span0, x, span) {   // x（canvas座標）の位置の足を固定したまま本数を span に
    var n = stRef.current.n; if (n < 2) return;
    span = Math.max(Math.min(8, n), Math.min(n, Math.round(span)));
    var fr = Math.max(0, Math.min(1, (x - padL) / (W - padL - padR))), anc = f0 + fr * span0;
    var f = Math.round(anc - fr * span); f = Math.max(0, Math.min(n - span, f));
    setView({ f: f, t: f + span - 1 });
  };
  useEffect(function() {
    var cv = ref.current; if (!cv) return;
    var onW = function(e) {
      if (!acRef.current) return;   // 動かせる状態でなければページのスクロールのまま
      e.preventDefault();
      var st = stRef.current, span = st.to - st.from + 1, ns = span * (e.deltaY > 0 ? 1.15 : 1 / 1.15);
      if (Math.round(ns) === span) ns = span + (e.deltaY > 0 ? 1 : -1);
      _setSpan(st.from, span, _cx(e.clientX), ns);
    };
    cv.addEventListener("wheel", onW, { passive: false });
    return function() { cv.removeEventListener("wheel", onW); };
  }, [si < 0, W]);
  var _pDown = function(e) {
    var g = gRef.current; if (!Object.keys(g.pts).length) g.moved = false;
    if (!acRef.current) { g.pts = {}; g.moved = false; return; }   // 動かせる状態になるまでドラッグ・ピンチは受けない（クリックは onClick で受ける）
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e) {}
    g.pts[e.pointerId] = _cx(e.clientX);
    var ks = Object.keys(g.pts), st = stRef.current;
    g.f0 = st.from; g.span0 = st.to - st.from + 1;
    if (ks.length === 1) { g.x0 = g.xd = g.pts[ks[0]]; }
    else if (ks.length >= 2) { var a = g.pts[ks[0]], b = g.pts[ks[1]]; g.d0 = Math.max(10, Math.abs(a - b)); g.m0 = (a + b) / 2; }
  };
  var _pMove = function(e) {
    var g = gRef.current; if (!acRef.current || g.pts[e.pointerId] == null) return;
    g.pts[e.pointerId] = _cx(e.clientX);
    var ks = Object.keys(g.pts), n = stRef.current.n;
    if (ks.length >= 2) {
      var a = g.pts[ks[0]], b = g.pts[ks[1]], d = Math.max(10, Math.abs(a - b));
      g.moved = true; _setSpan(g.f0, g.span0, g.m0, g.span0 * g.d0 / d);
    } else if (ks.length === 1) {
      if (e.pointerType === "mouse" && (e.buttons & 3) !== 3) { if (Math.abs(g.pts[ks[0]] - g.xd) > 5) g.moved = true; g.x0 = g.pts[ks[0]]; var st0 = stRef.current; g.f0 = st0.from; g.span0 = st0.to - st0.from + 1; return; }   // マウスは左右同時押しのときだけ左右に動かす
      var dx = g.pts[ks[0]] - g.x0; if (Math.abs(dx) > 5) g.moved = true;
      if (!g.moved) return;
      var cw0 = (W - padL - padR) / g.span0, f = Math.round(g.f0 - dx / cw0);
      f = Math.max(0, Math.min(n - g.span0, f)); setView({ f: f, t: f + g.span0 - 1 });
    }
  };
  var _pUp = function(e) {
    var g = gRef.current; delete g.pts[e.pointerId];
    var ks = Object.keys(g.pts), st = stRef.current;
    if (ks.length === 1) { g.x0 = g.pts[ks[0]]; g.f0 = st.from; g.span0 = st.to - st.from + 1; }
  };
  var _kI = _p.kitenT ? _snlIdxAt(bars, _p.kitenT, tf) : -1;
  useEffect(function() {
    var cv = ref.current; if (!cv || si < 0) return;
    var dpr = window.devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0b0b0b"; ctx.fillRect(0, 0, W, H);
    var lo = Infinity, hi = -Infinity, lv = Number(_p.level), hasLv = _p.level !== "" && _p.level != null && !isNaN(lv);
    for (var i = from; i <= to; i++) { var b = bars[i]; if (b.l < lo) lo = b.l; if (b.h > hi) hi = b.h; }   // 縦の範囲＝足・水準線・起点だけ（遠い EMA は範囲外＝右端に↑↓で名前と値）2026-11-07
    if (hasLv) { lo = Math.min(lo, lv); hi = Math.max(hi, lv); }
    if (_p.kitenP != null && !isNaN(_p.kitenP)) { lo = Math.min(lo, _p.kitenP); hi = Math.max(hi, _p.kitenP); }
    (_p.hl || []).forEach(function(L) { if (L.v != null && !isNaN(L.v)) { lo = Math.min(lo, L.v); hi = Math.max(hi, L.v); } });   // 記録カード：EP・損切・実現到達の横線 2026-11-09
    (_p.mk || []).forEach(function(M) { if (M.i >= from && M.i <= to && M.p != null && !isNaN(M.p)) { lo = Math.min(lo, M.p); hi = Math.max(hi, M.p); } });   // 記録カード：決済の印
    var pad = Math.max(1, (hi - lo) * 0.06); lo -= pad; hi += pad;
    var Y = function(p) { return padT + (hi - p) / (hi - lo) * (H - padT - padB); };
    var X = function(i) { return padL + (i - from) * cw + cw / 2; };
    // 価格の横線＝基本10円・10円の間隔が40px以上（相当拡大）なら5円。数字は重ならないよう間引く（10/20/50/100…円ごと）
    var ppy = (H - padT - padB) / (hi - lo), steps = [5, 10, 20, 50, 100, 200, 500, 1000], gs = ppy * 10 >= 40 ? 5 : 10;
    while (gs * ppy < 3 && steps.indexOf(gs) < steps.length - 1) gs = steps[steps.indexOf(gs) + 1];
    var ls = gs; for (var s = steps.indexOf(gs); s < steps.length; s++) { ls = steps[s]; if (ls * ppy >= 11) break; }   // 数字は基本その刻みごと（10円）。11px未満で重なるときだけ間引く
    ctx.font = "9px sans-serif"; ctx.textBaseline = "middle";
    for (var g = Math.ceil(lo / gs) * gs; g <= hi; g += gs) { var y = Y(g), lb = g % ls === 0; ctx.strokeStyle = lb ? "#262626" : "#181818"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); if (lb) { ctx.fillStyle = "#8a8a8a"; ctx.textAlign = "left"; ctx.fillText(String(g), W - padR + 3, y); } }
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "center";
    var _bm = tf === "5" ? 5 : 1, _iv = [5, 10, 15, 30, 60, 120].filter(function(v) { return v % _bm === 0; }), lbI = _iv[_iv.length - 1];
    for (var q = 0; q < _iv.length; q++) if (_iv[q] / _bm * cw >= 42) { lbI = _iv[q]; break; }
    var _lastLx = -1e9; for (var j = from; j <= to; j++) { var mm = _snlTm(bars[j].t); if (mm != null && mm % lbI === 0 && X(j) - _lastLx >= 36) { _lastLx = X(j); var x = X(j); ctx.strokeStyle = "#1a1a1a"; ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke(); ctx.fillStyle = "#8a8a8a"; if (x >= padL + 14 && x <= W - padR - 6) ctx.fillText(bars[j].t, x, H - 4); } }
    ctx.save(); ctx.beginPath(); ctx.rect(padL, 0, W - padL - padR, H); ctx.clip();
    var sx = X(si); ctx.strokeStyle = "#fb923c"; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(sx, padT); ctx.lineTo(sx, H - padB); ctx.stroke(); ctx.setLineDash([]);
    if (si - 1 >= from) { ctx.fillStyle = "rgba(251,146,60,0.13)"; ctx.fillRect(X(si - 1) - cw / 2, padT, cw, H - padT - padB); }
    _SNL_LINES.forEach(function(L) { ctx.strokeStyle = L[2]; ctx.lineWidth = 1.2; ctx.beginPath(); var f = true; for (var i = from; i <= to; i++) { var v = bars[i][L[0]]; if (v == null) { f = true; continue; } var x = X(i), y = Y(v); if (f) { ctx.moveTo(x, y); f = false; } else ctx.lineTo(x, y); } ctx.stroke(); });
    for (var k = from; k <= to; k++) { var bb = bars[k], up = bb.c >= bb.o, col = up ? "#ff0054" : "#11ded9", x2 = X(k); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x2, Y(bb.h)); ctx.lineTo(x2, Y(bb.l)); ctx.stroke(); ctx.fillStyle = col; var y1 = Y(Math.max(bb.o, bb.c)), y2 = Y(Math.min(bb.o, bb.c)); ctx.fillRect(x2 - cw * 0.35, y1, cw * 0.7, Math.max(1, y2 - y1)); }
    if (hasLv) { var ly = Y(lv); ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 1.3; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(padL, ly); ctx.lineTo(W - padR, ly); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = "#fbbf24"; ctx.textAlign = "left"; ctx.fillText("水準 " + lv, padL + 2, ly - 3); }
    (_p.hl || []).forEach(function(L) { if (L.v == null || isNaN(L.v)) return; var hy = Y(L.v); ctx.strokeStyle = L.color; ctx.lineWidth = 1.2; ctx.setLineDash(L.dash ? [4, 3] : []); ctx.beginPath(); ctx.moveTo(padL, hy); ctx.lineTo(W - padR, hy); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = L.color; ctx.textAlign = "right"; ctx.fillText(L.label + " " + _snlR(L.v), W - padR - 3, hy - 3); });
    (_p.mk || []).forEach(function(M) { if (M.i < from || M.i > to || M.p == null || isNaN(M.p)) return; var mx = X(M.i), my = Y(M.p); if (M.ring) { ctx.strokeStyle = M.color; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.stroke(); return; } ctx.fillStyle = M.color; ctx.strokeStyle = "#0b0b0b"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.fillText(M.label, mx, my + 13); ctx.font = "9px sans-serif"; });
    if (_kI >= from && _kI <= to) { var kb = bars[_kI], kpY = (_p.kitenP != null && !isNaN(_p.kitenP)) ? Y(_p.kitenP) : Y(kb.l); ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X(_kI), kpY, 5, 0, Math.PI * 2); ctx.stroke(); }
    (_p.passVals || []).forEach(function(v) { var y = Y(v); ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(W - padR - 3, y, 2.4, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
    var _offU = 0, _offD = 0; ctx.font = "9px sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    _SNL_LINES.forEach(function(L) { var v = bars[to] && bars[to][L[0]]; if (v == null) return; var up = v > hi; if (!up && v >= lo) return;
      var yy = up ? padT + 6 + 11 * _offU++ : H - padB - 6 - 11 * _offD++; ctx.fillStyle = L[2]; ctx.fillText((up ? "↑" : "↓") + L[1] + " " + _snlR(v), W - padR - 8, yy); });
  }, [bars, si, from, to, _p.level, _p.kitenT, _p.kitenP, (_p.passVals || []).join(","), W, H, tf, JSON.stringify(_p.hl || null), JSON.stringify(_p.mk || null)]);
  if (si < 0) return null;
  return React.createElement("canvas", { ref: ref, title: (_p.onPick ? "足をタップすると起点の足の時刻（起点が「無し」ならその足の実体の安値も株価欄）に入ります。" : "") + (active ? "" : "一度クリックすると動かせます（外を押すと解除）。") + "ホイール／ピンチで拡大縮小・左右ボタン同時押し（iPadは1本指）のドラッグで左右",
    onPointerDown: _pDown, onPointerMove: _pMove, onPointerUp: _pUp, onPointerCancel: _pUp, onContextMenu: function(e) { e.preventDefault(); },
    onClick: function(e) { if (gRef.current.moved) return; if (!acRef.current) setActive(true); if (!_p.onPick) return; var x = _cx(e.clientX); var i = from + Math.floor((x - padL) / cw); if (i >= from && i <= to && bars[i]) _p.onPick(bars[i]); },
    style: { touchAction: "pan-y", width: W, height: "auto", aspectRatio: W + " / " + H, display: "block", borderRadius: 6, border: active ? "1px solid #fb923c" : "1px solid #333", boxShadow: active ? "0 0 0 2px rgba(251,146,60,0.35)" : "none", cursor: _p.onPick ? "crosshair" : "default", flexShrink: 0, maxWidth: "100%" } });
}
// 右の縦の並び（上＝基準ライン／水準線、下＝起点）
function _snlFlowNode(o) {
  var row = function(key, dot, dotCol, name, val, tag, tagBg) {
    return React.createElement("div", { key: key, style: { display: "flex", alignItems: "center", gap: 5, fontSize: 12, whiteSpace: "nowrap" } },
      React.createElement("span", { style: { color: dotCol, fontSize: 13, width: 14, textAlign: "center" } }, dot),
      React.createElement("b", { style: { color: "#333" } }, name),
      val != null && val !== "" ? React.createElement("span", { style: { color: "#999", fontSize: 10 } }, val) : null,
      tag ? React.createElement("span", { style: { fontSize: 9, fontWeight: 800, color: "#fff", background: tagBg, borderRadius: 4, padding: "0 5px" } }, tag) : null);
  };
  var arrow = function(k) { return React.createElement("div", { key: k, style: { color: "#C4B5A4", fontSize: 11, lineHeight: "11px", marginLeft: 3 } }, "↑"); };
  var out = [];
  out.push(row("ep", "◎", "#B45309", (o.bNames && o.bNames.length) ? o.bNames.join("・") : "なし", o.level !== "" && o.level != null ? "基準ライン " + o.level : "基準ライン 未入力", o.bShow ? "基準ライン" : "基準ライン", "#B45309"));
  (o.pass || []).forEach(function(p, i) { out.push(arrow("a" + i)); out.push(row("p" + i, "○", "#64748B", p.n, p.v != null ? _snlR(p.v) : "", null)); });
  if (o.passNone) { out.push(arrow("an")); out.push(row("pn", "○", "#94A3B8", "通過なし（直近）", "", null)); }
  if (o.kList && o.kList.length > 1) {   // 2026-11-25 起点が複数＝高い順に縦に並べ、一番上（高い線）だけ「起点」（ユーザー指示・v745で一番下→一番上）
    // 2026-11-25 札は強い線を優先＝200EMA→50EMA→VWAP（ユーザー指示「強さは200→50→VWAPの順」）・どれも無ければ一番上。並びは値の高い順のまま・表示だけ。
    var _kPri = ["200EMA", "50EMA", "VWAP"], _kTop = 0;
    for (var _pi = 0; _pi < _kPri.length; _pi++) { var _fx = -1; o.kList.forEach(function(k, i) { if (_fx < 0 && k.n === _kPri[_pi]) _fx = i; }); if (_fx >= 0) { _kTop = _fx; break; } }
    o.kList.forEach(function(k, i) {
      var last = i === _kTop;
      out.push(arrow("ak" + i));
      out.push(last ? row("k", "●", "#0369A1", k.n, [k.v != null ? _snlR(k.v) : null, o.kTime || null].filter(Boolean).join(" ／ "), "起点", "#0369A1")
        : row("k" + i, "○", "#0369A1", k.n, k.v != null ? _snlR(k.v) : "", null));
    });
    return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 2, paddingTop: 4 } }, out);
  }
  out.push(arrow("ak"));
  out.push(row("k", "●", "#0369A1", (o.kNames && o.kNames.length) ? o.kNames.join("・") : "未選択", [o.kPrice != null ? _snlR(o.kPrice) : null, o.kTime || null].filter(Boolean).join(" ／ "), "起点", "#0369A1"));
  return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 2, paddingTop: 4 } }, out);
}

function _TimeDialPicker(_p) {
  var value = _p.value || "", onCommit = _p.onCommit, onCancel = _p.onCancel;
  var HRS = [9, 10, 11, 12, 13, 14, 15];
  var p2 = function(n) { return String(n).padStart(2, "0"); };
  var mt0 = /^(\d{1,2}):(\d{2})$/.exec(value);
  var _sH = useState(mt0 ? +mt0[1] : null), hh = _sH[0], setHh = _sH[1];
  var _sM = useState(mt0 ? +mt0[2] : null), mm = _sM[0], setMm = _sM[1];
  var _sV = useState(null), hov = _sV[0], setHov = _sV[1];
  var svgRef = useRef(null), dragRef = useRef(false);
  var minAt = function(ev) {
    var el = svgRef.current; if (!el) return null;
    var r = el.getBoundingClientRect(), dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    var deg = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
    return Math.round(deg / 6) % 60;
  };
  var pick = function(ev) {
    var m0 = minAt(ev); if (m0 == null) return;
    setMm(m0);
    if (hh == null) setHh(Math.min(15, Math.max(9, new Date().getHours())));
  };
  var kids = [React.createElement("circle", { key: "bg", cx: 120, cy: 120, r: 116, fill: "#f5f4f0", stroke: "#ddd" })];
  for (var i = 0; i < 60; i++) { var a = i * 6 * Math.PI / 180, r1 = i % 5 ? 106 : 99; kids.push(React.createElement("line", { key: "t" + i, x1: 120 + r1 * Math.sin(a), y1: 120 - r1 * Math.cos(a), x2: 120 + 113 * Math.sin(a), y2: 120 - 113 * Math.cos(a), stroke: i % 5 ? "#ccc" : "#888", strokeWidth: i % 5 ? 1 : 2 })); }
  for (var j = 0; j < 12; j++) { var a2 = j * 30 * Math.PI / 180; kids.push(React.createElement("text", { key: "n" + j, x: 120 + 80 * Math.sin(a2), y: 120 - 80 * Math.cos(a2) + 7, textAnchor: "middle", fontSize: 19, fill: "#333", style: { userSelect: "none", pointerEvents: "none" } }, p2(j * 5))); }
  if (hov != null && hov !== mm) { var ah = hov * 6 * Math.PI / 180, hx = 120 + 102 * Math.sin(ah), hy = 120 - 102 * Math.cos(ah);
    kids.push(React.createElement("line", { key: "hvl", x1: 120, y1: 120, x2: hx, y2: hy, stroke: "#93C5FD", strokeWidth: 2, strokeDasharray: "4 3" }));
    kids.push(React.createElement("circle", { key: "hvk", cx: hx, cy: hy, r: 15, fill: "#DBEAFE", stroke: "#60A5FA" }));
    kids.push(React.createElement("text", { key: "hvt", x: hx, y: hy + 5, textAnchor: "middle", fontSize: 14, fontWeight: 700, fill: "#1D4ED8", style: { userSelect: "none", pointerEvents: "none" } }, p2(hov))); }
  if (mm != null) { var am = mm * 6 * Math.PI / 180, x = 120 + 102 * Math.sin(am), y = 120 - 102 * Math.cos(am);
    kids.push(React.createElement("line", { key: "hand", x1: 120, y1: 120, x2: x, y2: y, stroke: "#0a6cff", strokeWidth: 3 }));
    kids.push(React.createElement("circle", { key: "knob", cx: x, cy: y, r: 11, fill: "#0a6cff" }));
    kids.push(React.createElement("circle", { key: "ctr", cx: 120, cy: 120, r: 4, fill: "#0a6cff" })); }
  var ok = hh != null && mm != null;
  return React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "stretch", border: "1px solid #ddd", borderRadius: 8, padding: 6, marginBottom: 8, background: "#fff", maxWidth: 330 } },
    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 3, width: 44 } }, HRS.map(function(h) {
      var sel = hh === h;
      return React.createElement("button", { key: h, type: "button", onClick: function() { setHh(h); },
        style: { flex: 1, padding: "3px 0", fontSize: 13, borderRadius: 5, cursor: "pointer", border: "1px solid " + (sel ? "#0a6cff" : "#ddd"), background: sel ? "#0a6cff" : "#fff", color: sel ? "#fff" : "#222", fontWeight: sel ? 700 : 400 } }, h + "時");
    })),
    React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 0 } },
      React.createElement("svg", { ref: svgRef, viewBox: "0 0 240 240", style: { display: "block", width: "100%", maxWidth: 170, touchAction: "none", cursor: "pointer" },
        onPointerDown: function(e) { dragRef.current = true; setHov(null); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e) {} pick(e); },
        onPointerMove: function(e) { if (dragRef.current) { pick(e); setHov(null); } else if (e.pointerType === "mouse") setHov(minAt(e)); },
        onPointerLeave: function() { setHov(null); },
        onPointerUp: function() { dragRef.current = false; },
        onPointerCancel: function() { dragRef.current = false; }
      }, kids),
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, width: "100%" } },
        React.createElement("span", { style: { flex: 1, textAlign: "center", fontSize: 17, fontWeight: 800, color: ok ? "#222" : "#aaa", fontVariantNumeric: "tabular-nums" } }, (hh == null ? "--" : p2(hh)) + ":" + (mm == null ? "--" : p2(mm))),
        React.createElement("button", { type: "button", onClick: function() { if (onCancel) onCancel(); }, style: { padding: "5px 8px", fontSize: 11, borderRadius: 5, cursor: "pointer", border: "1px solid #ddd", background: "#f5f4f0", color: "#555" } }, "取消"),
        React.createElement("button", { type: "button", disabled: !ok, onClick: function() { if (ok) onCommit(p2(hh) + ":" + p2(mm)); }, style: { padding: "5px 12px", fontSize: 12, fontWeight: 700, borderRadius: 5, cursor: ok ? "pointer" : "default", border: "1px solid " + (ok ? "#0a6cff" : "#ccc"), background: ok ? "#0a6cff" : "#eee", color: ok ? "#fff" : "#999" } }, "確定")))
  );
}

function EntryRecordForm(_ref_erf) {
  // 2026-11-22 開いている間は後ろの画面をスクロールさせない（ユーザー報告「スクロールを続けると後ろの暗い画面がスクロールされる」）。閉じたら元に戻す（重ねて開いても数で管理）。
  useEffect(function() { var b = document.body, h = document.documentElement; window.__snFormLock = (window.__snFormLock || 0) + 1;
    if (window.__snFormLock === 1) { window.__snFormLockPrev = [b.style.overflow, h.style.overflow]; b.style.overflow = "hidden"; h.style.overflow = "hidden"; }
    return function() { window.__snFormLock = Math.max(0, (window.__snFormLock || 1) - 1); if (!window.__snFormLock) { var pv = window.__snFormLockPrev || ["", ""]; b.style.overflow = pv[0]; h.style.overflow = pv[1]; } }; }, []);
  var data = _ref_erf.data,
    save = _ref_erf.save,
    initial = _ref_erf.initial,  
    onClose = _ref_erf.onClose;
  var custom = data.custom || {};
  var allStocks = custom.stocks && custom.stocks.length > 0 ? custom.stocks : _DEF_STOCKS_FROZEN;
  var signalTags = custom.signalTags || [];
  // 仮シグナル 2026-09-22: 通常シグナルとは別リストで、チップ欄の下段に並ぶ。通常/カスタムとは排他。
  var provTags = Array.isArray(custom.provSignalTags) ? custom.provSignalTags : [];
  var _isProvT = function(t) { return provTags.indexOf(t) >= 0; };
  // 2026-11-24 記録フォームのシグナルのチップをドラッグで並べ替え（ユーザー選択「いつでもドラッグ」・仮シグナルの段も・段をまたぐ移動は⬆⬇のまま）。
  //   7px 動かしてから並べ替え開始（短く押すだけなら今どおり選択）。離したら custom.signalTags / provSignalTags を書き換え（設定の📡シグナル管理と同じ並び）。
  //   作りは app-04 _EpnChipMgr のドラッグと同じ。
  var _useStateSGO = useState(null), _sgOrd = _useStateSGO[0], setSgOrd = _useStateSGO[1];   // ドラッグ中だけ {k, list}
  var _sgDragRef = useRef(null), _sgMovedRef = useRef(false);
  var _sgList = function(k, base) { return (_sgOrd && _sgOrd.k === k) ? _sgOrd.list : base; };
  var _sgDragProps = function(t, k, base, style) {
    var d0 = _sgDragRef.current, dragging = !!(d0 && d0.started && d0.name === t && d0.k === k);
    return {
      "data-sgchip": k + "|" + t,
      onPointerDown: function(e) { if (e.button != null && e.button !== 0) return; _sgDragRef.current = { name: t, k: k, sx: e.clientX, sy: e.clientY, started: false, list: null }; },
      onPointerMove: function(e) {
        var d = _sgDragRef.current; if (!d || d.name !== t || d.k !== k) return;
        if (!d.started) {
          if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 7) return;
          d.started = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e0) {}
          d.list = base.slice(); _sgMovedRef.current = true; setSgOrd({ k: k, list: d.list.slice() }); return;
        }
        var el = document.elementFromPoint(e.clientX, e.clientY);
        var chip = (el && el.closest) ? el.closest("[data-sgchip]") : null;
        if (!chip) return;
        var ov = chip.getAttribute("data-sgchip") || "", bar = ov.indexOf("|");
        if (ov.slice(0, bar) !== k) return;   // 段をまたぐ移動はしない
        var over = ov.slice(bar + 1);
        if (!over || over === d.name) return;
        var lst = d.list.slice(), fi = lst.indexOf(d.name), ti = lst.indexOf(over);
        if (fi < 0 || ti < 0 || fi === ti) return;
        lst.splice(fi, 1); lst.splice(ti, 0, d.name); d.list = lst; setSgOrd({ k: k, list: lst.slice() });
      },
      onPointerUp: function() {
        var d = _sgDragRef.current; _sgDragRef.current = null;
        if (d && d.started && d.list) {
          var fin = d.list.slice();
          save(function(prev) {
            var _c = Object.assign({}, prev.custom || {});
            var cur = Array.isArray(_c[k]) ? _c[k] : [];
            var nx = fin.filter(function(x) { return cur.indexOf(x) >= 0; });
            cur.forEach(function(x) { if (nx.indexOf(x) < 0) nx.push(x); });   // 途中で増えた名前は落とさない
            _c[k] = nx;
            return Object.assign({}, prev, { custom: _c });
          });
          setTimeout(function() { _sgMovedRef.current = false; }, 0);
        }
        setSgOrd(null);
      },
      onPointerCancel: function() { _sgDragRef.current = null; _sgMovedRef.current = false; setSgOrd(null); },
      style: Object.assign({}, style || {}, { touchAction: "none", boxShadow: dragging ? "0 2px 8px rgba(0,0,0,0.3)" : null, transform: dragging ? "scale(1.06)" : null, opacity: dragging ? 0.9 : null, borderRadius: 6 })
    };
  };
  var isEdit = !!(initial && initial.signal);
  // 二重送信ガード: 新規記録の保存中に保存ボタンを連打しても重複作成しない。2026-06-20
  var _savingRef = useRef(false);

  var initSig = isEdit ? initial.signal : {};
  // 常にEP起算方式フォーム（OS1〜5固定欄・scheme:3で保存）。旧記録の編集も新レイアウトで再入力する。
  var isV2Form = true;
  // scheme:2（旧ミラー同期方式）の記録取り込み: _epLegs（写し除去済みの実在足の並び）を位置でOS2〜OS5欄へ展開し直す。
  // 同期導入前の記録（OS2/OS3欄が空でhold欄に実データ）はhold欄の足がOS2/OS3欄へ入る。scheme:3・旧記録はそのまま。
  var _initHold = (function() {
    var o = {
      os2High: initSig.os2High, os2HighSign: initSig.os2HighSign || "+", os2Conf: initSig.os2Conf, os2ConfSign: initSig.os2ConfSign || null,
      os3High: initSig.os3High, os3HighSign: initSig.os3HighSign || "+", os3Conf: initSig.os3Conf, os3ConfSign: initSig.os3ConfSign || null,
      hHigh: initSig.holdHighVal, hHighS: initSig.holdHighSign, hW: initSig.holdWidth, hWS: initSig.holdWidthSign, hOC: initSig.holdOsConf,
      h2High: initSig.hold2HighVal, h2HighS: initSig.hold2HighSign, h2W: initSig.hold2Width, h2WS: initSig.hold2WidthSign, h2OC: initSig.hold2OsConf
    };
    // scheme:3は既にOS2〜OS5が正しい位置→素通し。scheme:2＝旧ミラー同期方式・schemeなし＝OS1〜5概念導入前の
    // 旧記録（H1=holdHighVal・H2=hold2HighVal）はともに_epLegs順で実在足をOS2〜OS5へ展開＝旧H1→OS2・旧H2→OS3。
    if (initSig.scheme === 3) return o;
    var _Li = _epLegs(initSig);
    if (!_Li.length || _Li[0].role !== "os1") return o;
    var _osS = function(v) { return v == null ? null : v < 0 ? "-" : "+"; };
    var _hS = function(v) { return v == null ? null : v < 0 ? "+" : "-"; };
    var _bi = function(i) { return _Li[i] || { h: null, c: null }; };
    var _b1 = _bi(1), _b2 = _bi(2), _b3 = _bi(3), _b4 = _bi(4);
    return {
      os2High: _b1.h != null ? Math.abs(_b1.h) : null, os2HighSign: _b1.h != null ? _osS(_b1.h) : "+", os2Conf: _b1.c != null ? Math.abs(_b1.c) : null, os2ConfSign: _osS(_b1.c),
      os3High: _b2.h != null ? Math.abs(_b2.h) : null, os3HighSign: _b2.h != null ? _osS(_b2.h) : "+", os3Conf: _b2.c != null ? Math.abs(_b2.c) : null, os3ConfSign: _osS(_b2.c),
      hHigh: _b3.h != null ? Math.abs(_b3.h) : null, hHighS: _hS(_b3.h), hW: _b3.c != null ? Math.abs(_b3.c) : null, hWS: _hS(_b3.c), hOC: null,
      h2High: _b4.h != null ? Math.abs(_b4.h) : null, h2HighS: _hS(_b4.h), h2W: _b4.c != null ? Math.abs(_b4.c) : null, h2WS: _hS(_b4.c), h2OC: null
    };
  })();
  var _useStateE1 = useState((initial && initial.date) || todayStr()),
    _useStateE2 = _slicedToArray(_useStateE1, 2),
    fDate = _useStateE2[0], setFDate = _useStateE2[1];
  var _useStateE3 = useState((initial && initial.stock) || (allStocks[0] || "")),
    _useStateE4 = _slicedToArray(_useStateE3, 2),
    fStock = _useStateE4[0], setFStock = _useStateE4[1];
  var _useStateE5 = useState(initSig.time || ""),
    _useStateE6 = _slicedToArray(_useStateE5, 2),
    fTime = _useStateE6[0], setFTime = _useStateE6[1];
  var _useStateTp = useState(false), _tpTmp = _slicedToArray(_useStateTp, 2), fTimeOpen = _tpTmp[0], setFTimeOpen = _tpTmp[1];
  var _useStateE7 = useState(!!initSig.isCustomTag),
    _useStateE8 = _slicedToArray(_useStateE7, 2),
    fIsCustom = _useStateE8[0], setFIsCustom = _useStateE8[1];
  var _useStateE9 = useState(initSig.tags ? initSig.tags : (initSig.tag && initSig.tag !== "__custom__" ? [initSig.tag] : [])),
    _useStateE10 = _slicedToArray(_useStateE9, 2),
    fTags = _useStateE10[0], setFTags = _useStateE10[1];
  // 確定浮き足残り（OS1の確定で必ず終値エントリー）2026-11-25。既存の記録で closeEp が無いものは「OS1の終値に合わせる」を押すまで今のまま（fCsOn）。
  var _useStateCSO = useState(isEdit ? (initSig.closeEp === true || !_snCloseSig(initSig)) : true), fCsOn = _useStateCSO[0], setFCsOn = _useStateCSO[1];
  var _fCloseSigT = _snCloseSigTags(fTags), _fCloseSig = _fCloseSigT && fCsOn;
  // いま仮シグナルを選んでいるか＝保存時に算入フラグを強制する。
  // ⚠️fTags は上の useState で代入されるので、**この行より前に置くと var 巻き上げで undefined.some() になる**。
  var _fIsProv = fTags.length > 0 && fTags.every(_isProvT);   // 本シグナルが1つでもあれば算入 2026-11-09（ユーザー指示）
  // シグナル名をこの場で追加して、そのまま選択する 2026-09-22b（ユーザー要望）。
  // 従来はマスター管理が設定画面にしか無く、記録中に思いついたシグナルを足すには一度フォームを閉じる必要があった。
  // とくに仮シグナルは「試しに使ってみる」のが性格なので、ここから足せないと存在にすら気づけない。
  // ⚠️通常と仮で同じ名前は許さない（同じタグ名が両方のリストにあると排他が壊れ、算入判定が名前で決まらなくなる）。
  //   既にあるときはエラーにせず、その既存タグを選択するだけにする。
  var _addSigTag = function(isProv) {
    var _ask = isProv ? "追加する仮シグナル名（合計損益には算入しません）" : "追加するシグナル名";
    window._snPrompt(_ask, "").then(function(v) {
      var nm = (v == null) ? "" : String(v).normalize("NFC").trim();
      if (!nm) return;
      var _inSig = signalTags.indexOf(nm) >= 0, _inProv = provTags.indexOf(nm) >= 0;
      var _pick = function(asProv) {
        // 排他: 仮を足したら通常を外す／通常を足したら仮とカスタムを外す。
        setFTags(function(prev) { return prev.indexOf(nm) >= 0 ? prev : prev.concat([nm]); });   // 通常と仮は一緒に選べる 2026-11-09
        setFIsCustom(false);
      };
      if (_inSig || _inProv) {
        window._snAlert("「" + nm + "」は既に" + (_inProv ? "仮シグナル" : "シグナル") + "にあります。選択しました。");
        _pick(_inProv);
        return;
      }
      var _key = isProv ? "provSignalTags" : "signalTags";
      save(function(prev) {
        var _c = Object.assign({}, prev.custom || {});
        var cur = Array.isArray(_c[_key]) ? _c[_key] : [];
        if (cur.indexOf(nm) >= 0) return prev;
        _c[_key] = cur.concat([nm]);
        return Object.assign({}, prev, { custom: _c });
      });
      _pick(isProv);
    });
  };
  // シグナル名の変更 2026-09-28（ユーザー要望）。
  // ⚠️**新旧で別シグナルにしない**のが要件。記録側の tag/tags/sigDetailキー・各マスターをまとめて
  //   書き換える _elSignalRenameData（設定のシグナル管理と同じ処理）に通すので、過去記録もそのまま追従する。
  //   ここで custom.signalTags だけ差し替えると、過去記録が旧名のまま孤児タグになって別シグナル扱いになる。
  // ⚠️通常↔仮をまたぐ改名は拒否する。同じ名前が両方のリストに乗ると排他が壊れ、合計に入るかが名前で決まらなくなる。
  // 同じ種別内の既存名へ変えるのは「統合」として許す（_elSignalRenameData が記録ごと統合・重複除去してくれる）。
  var _uRnM = useState(false), _rnMode = _uRnM[0], _setRnMode = _uRnM[1];
  var _renameSigTag = function(t, isProv) {
    window._snPrompt("シグナル名を変更（過去の記録もこの名前に変わります）", t).then(function(v) {
      var nm = (v == null) ? "" : String(v).normalize("NFC").trim();
      if (!nm || nm === t) return;
      var _other = isProv ? signalTags : provTags;
      if (_other.indexOf(nm) >= 0) {
        window._snAlert("「" + nm + "」は" + (isProv ? "通常シグナル" : "仮シグナル") + "にあります。通常と仮で同じ名前は使えません。");
        return;
      }
      var _same = (isProv ? provTags : signalTags).indexOf(nm) >= 0;
      var _go = function() {
        save(function(prev) { return _elSignalRenameData(prev, t, nm); });
        // フォーム側の選択・詳細もタグ名をキーにしているので、ここで付け替えないと旧名のまま取り残される。
        setFTags(function(prev) { var o = []; prev.forEach(function(x) { var y = (x === t) ? nm : x; if (o.indexOf(y) < 0) o.push(y); }); return o; });
        var _rekey = function(setter) { setter(function(prev) { if (!prev || !prev[t]) return prev; var n = Object.assign({}, prev); n[nm] = n[nm] || n[t]; delete n[t]; return n; }); };
        _rekey(setFSigDetail);
        _rekey(setFSecBar);
        _rekey(setFSigTf);   // シグナルの分足 2026-11-22
      };
      if (_same) { window._snConfirm("「" + t + "」を既存の「" + nm + "」に統合します。両方の記録が「" + nm + "」になります。よろしいですか？").then(function(ok) { if (ok) _go(); }); return; }
      _go();
    });
  };
  // シグナルの削除 2026-09-28d（ユーザー要望「シグナルは同画面からも消去できるようにして」）。
  // ⚠️設定画面の削除と**同じ意味**にそろえる＝マスター（一覧）から消すだけで、過去の記録に付いたタグは残す。
  //   記録からも消したい場合はシグナル欄の下の「プール外の削除済みシグナルを全記録から一括除去」を使う（既存動線）。
  //   ここで記録まで消すと、設定から消した場合と挙動が食い違ううえ、取り返しがつかない。
  var _cntRecsWithTag = function(t) {
    var n = 0;
    _elCollectAllSignals(data).forEach(function(r) {
      var sg = r && r.signal; if (!sg) return;
      var ts = (sg.tags && sg.tags.length) ? sg.tags : (sg.tag && sg.tag !== "__custom__" ? [sg.tag] : []);
      if (ts.indexOf(t) >= 0) n++;
    });
    return n;
  };
  // 仮シグナルの昇格（通常へ）2026-09-29（ユーザー要望「新規エントリー記録画面などでもできるようにしたい」）。
  // 設定→🌱仮シグナル管理の「→ 通常へ」と**同じ _elProvPromoteData** を使う＝入口が増えても挙動は1本。
  // ⚠️過去記録の算入フラグが外れるので、その日の合計・カレンダー・月次の金額が変わる。件数を出して確認する。
  // ⚠️編集中の記録で仮を複数選んでいた場合、昇格した1つだけ残して他の仮は選択から外す。
  //   そうしないと「通常タグ＋仮タグ」が混ざった選択になり、排他の前提（_fIsProv で算入を決める）が崩れる。
  var _promoteSigTag = function(t) {
    var _n = _elProvPromoteCount(data, t);
    var _mix = false;
    window._snConfirm("「" + t + "」を通常シグナルへ昇格します。\n\n"
      + (_n ? ("該当する過去の記録 " + _n + "件が合計に算入されるようになり、その日の合計・カレンダー・月次の金額が変わります。\n\n") : "")
      + (_mix ? "この記録で選択中のほかの仮シグナルは選択から外れます。\n\n" : "")
      + "昇格しますか？").then(function(ok) {
      if (!ok) return;
      save(function(prev) { return _elProvPromoteData(prev, t); });
    });
  };
  // 仮シグナルへの降格（通常→仮）2026-11-05 ユーザー要望。_elProvDemoteData＝昇格の逆。過去記録が合計から外れるので件数を出して確認する。
  //   編集中の記録でこのタグと他の通常シグナルを併せて選んでいたら、仮との混在を避けるためこのタグを選択から外す。
  var _demoteSigTag = function(t) {
    var _n = _elProvDemoteCount(data, t);
    var _mix = false;
    window._snConfirm("「" + t + "」を仮シグナルへ降格します。\n\n"
      + (_n ? ("該当する過去の記録 " + _n + "件が合計に算入されなくなり、その日の合計・カレンダー・月次の金額が変わります（分析には残ります）。\n\n") : "")
      + (_mix ? "この記録ではほかの通常シグナルと一緒に選んでいるので、「" + t + "」は選択から外れます。\n\n" : "")
      + "降格しますか？").then(function(ok) {
      if (!ok) return;
      save(function(prev) { return _elProvDemoteData(prev, t); });
      if (_mix) setFTags(function(prev) { return prev.filter(function(x) { return x !== t; }); });
    });
  };
  var _delSigTag = function(t, isProv) {
    var _n = _cntRecsWithTag(t);
    window._snConfirm("「" + t + "」を" + (isProv ? "仮シグナル" : "シグナル") + "の一覧から削除します。\n\n"
      + (_n ? ("この名前が付いた過去の記録 " + _n + "件はそのまま残ります（記録からも消すには、シグナル欄の下にある「プール外の削除済みシグナルを全記録から一括除去」を使ってください）。\n\n") : "")
      + "削除しますか？").then(function(ok) {
      if (!ok) return;
      var _key = isProv ? "provSignalTags" : "signalTags";
      save(function(prev) {
        var _c = Object.assign({}, prev.custom || {});
        var cur = Array.isArray(_c[_key]) ? _c[_key] : [];
        _c[_key] = cur.filter(function(x) { return x !== t; });
        if (_c.sigSecLabels && _c.sigSecLabels[t]) { var _m = Object.assign({}, _c.sigSecLabels); delete _m[t]; _c.sigSecLabels = _m; }   // セクション名の設定も道連れ
        return Object.assign({}, prev, { custom: _c });
      });
      setFTags(function(prev) { return prev.filter(function(x) { return x !== t; }); });   // 編集中の記録で選択していたら外す
    });
  };
  // 詳細セクション名の変更（このシグナルだけ）2026-09-28。記録側の sigDetail は {b,k,f} のキーで持っているので、
  // 表示名を変えても過去記録の中身はそのまま読める＝別セクション扱いにはならない。
  var _renameSigSec = function(tag, sc) {
    window._snPrompt("「" + tag + "」の" + sc.num + "セクション名", sc.name).then(function(v) {
      var nm = (v == null) ? "" : String(v).trim();
      if (nm === sc.name) return;
      save(function(prev) {
        var _c = Object.assign({}, prev.custom || {});
        var _m = Object.assign({}, _c.sigSecLabels || {});
        var _o = Object.assign({}, _m[tag] || {});
        if (nm) _o[sc.key] = nm; else delete _o[sc.key];   // 空で確定＝既定名に戻す
        if (Object.keys(_o).length) _m[tag] = _o; else delete _m[tag];
        _c.sigSecLabels = _m;
        return Object.assign({}, prev, { custom: _c });
      });
    });
  };
  var _useStateE11 = useState(initSig.customTagText || ""),
    _useStateE12 = _slicedToArray(_useStateE11, 2),
    fCustomText = _useStateE12[0], setFCustomText = _useStateE12[1];
  var _useStateE13 = useState(initSig.rationale || ""),
    _useStateE14 = _slicedToArray(_useStateE13, 2),
    fRationale = _useStateE14[0], setFRationale = _useStateE14[1];
  var _useStateE15 = useState(initSig.entered === true || (isEdit && initSig.itemId != null)),
    _useStateE16 = _slicedToArray(_useStateE15, 2),
    fEntered = _useStateE16[0], setFEntered = _useStateE16[1];
  var _useStateE17 = useState(initSig.itemId || null),
    _useStateE18 = _slicedToArray(_useStateE17, 2),
    fItemId = _useStateE18[0], setFItemId = _useStateE18[1];
  // スルー（実エントリー3択の第3状態 2026-07-06）: entered=false＋passThrough=true で保存。_elInclTotalが常に不算入扱い・一覧は灰色表示。
  var _useStateTHR = useState(initSig.passThrough === true),
    _useStateTHRA = _slicedToArray(_useStateTHR, 2),
    fThru = _useStateTHRA[0], setFThru = _useStateTHRA[1];
  // スルーの根拠メモ（2026-07-06c）: スルー選択時のみ表示・signal.thruMemoに保存（反省・メモ欄と同システム=FastInput multiline+autoResize）。
  // スルーの理由（選択肢）2026-10-17: signal.thruReasons[]。文章の thruMemo は入力欄を廃止（既存記録の文章は表示のみ・保存時もそのまま残す）。
  var _useStateTHR = useState(Array.isArray(initSig.thruReasons) ? initSig.thruReasons.slice() : []),
    fThruReasons = _useStateTHR[0], setFThruReasons = _useStateTHR[1];
  var _useStateTHM = useState(initSig.thruMemo || ""),
    _useStateTHMA = _slicedToArray(_useStateTHM, 2),
    fThruMemo = _useStateTHMA[0], setFThruMemo = _useStateTHMA[1];
  // 要審議の状態＋根拠メモ（実エントリー第4状態 2026-07-14c）: 無エントリー扱い（合計不算入）だが分析母数には算入・見た目ピンク。signal.review/reviewMemoに保存。
  var _useStateRVW = useState(initSig.review === true),
    _useStateRVWA = _slicedToArray(_useStateRVW, 2),
    fReview = _useStateRVWA[0], setFReview = _useStateRVWA[1];
  var _useStateRVS = useState(initSig.review === true && initSig.passThrough !== true && initSig.reviewSkip === true),   // 要審議に見送りも併用しているか（signal.reviewSkip）2026-10-18
    fRevSkip = _useStateRVS[0], setFRevSkip = _useStateRVS[1];
  var _useStateRVR = useState(Array.isArray(initSig.reviewReasons) ? initSig.reviewReasons.slice() : []),   // 要審議の理由（選択肢）2026-10-17
    fReviewReasons = _useStateRVR[0], setFReviewReasons = _useStateRVR[1];
  var _useStateRVM = useState(initSig.reviewMemo || ""),
    _useStateRVMA = _slicedToArray(_useStateRVM, 2),
    fReviewMemo = _useStateRVMA[0], setFReviewMemo = _useStateRVMA[1];
  // 見送りの理由（2026-08-12 ユーザー要望「見送りを選択した場合、理由を強制テキスト入力させる」）。
  // スルー(thruMemo)・要審議(reviewMemo)には根拠メモがあったのに見送りだけ無かったので同じ形で新設＝signal.skipMemo。
  // ⚠️必須にするのは**新規保存のときだけ**（handleSaveの_vm）。既存の見送り記録は全部が理由なしなので、
  //   編集でも必須にすると「昔の記録を開いて別項目を直す→保存できない」になって詰む。
  var _useStateSKM = useState(initSig.skipMemo || ""),
    _useStateSKMA = _slicedToArray(_useStateSKM, 2),
    fSkipMemo = _useStateSKMA[0], setFSkipMemo = _useStateSKMA[1];
  // 2026-08-18 見送り理由の①選択肢（複数選択可・signal.skipReasons[]）。②詳細は上の fSkipMemo（従来のまま）。
  // ⚠️保存済みの名前がマスターから消えていても**選択状態は落とさない**（過去記録を開いて別項目を直すだけで理由が消える事故を防ぐ）。
  //   マスターに無い名前は下のUIで「マスター外」チップとして選択済みのまま出す。
  // ⚠️予約タグ(_EL_SKIP_MISS)はstateに入れない＝**stateは「ユーザーが選んだ理由」だけ**を持ち、未達は保存時に派生で足す。
  //   入れてしまうと「マスターに無い名前」＝マスター外チップとして出てしまい、手で外せる普通の選択肢に見えてしまう。
  var _useStateSKR = useState(Array.isArray(initSig.skipReasons) ? initSig.skipReasons.filter(function(x) { return x && x !== _EL_SKIP_MISS; }) : []),
    _useStateSKRA = _slicedToArray(_useStateSKR, 2),
    fSkipReasons = _useStateSKRA[0], setFSkipReasons = _useStateSKRA[1];
  // 選択肢マスターの管理UI（追加/改名/削除/ドラッグ並べ替え）＝応用αの根拠選択肢(fRsnOrder/fRsnInput)と同方式。
  //   window.prompt はiPad(standalone)で無反応なのでインライン入力にしている（2026-07-06e と同じ理由）。
  var _useStateSKMG = useState(false),
    _useStateSKMGA = _slicedToArray(_useStateSKMG, 2),
    fSkipRsnMgr = _useStateSKMGA[0], setFSkipRsnMgr = _useStateSKMGA[1];
  var _useStateSKO = useState(null),
    _useStateSKOA = _slicedToArray(_useStateSKO, 2),
    fSkipRsnOrder = _useStateSKOA[0], setFSkipRsnOrder = _useStateSKOA[1];
  var _skipRsnDragRef = useRef(null);
  var _skipRsnMovedRef = useRef(false);
  var _useStateSKI = useState(null),
    _useStateSKIA = _slicedToArray(_useStateSKI, 2),
    fSkipRsnInput = _useStateSKIA[0], setFSkipRsnInput = _useStateSKIA[1];
  var _skipRsnValRef = useRef("");
  // シグナル詳細（3セクション化 2026-07-07c）: 選択タグごとに {b:①底抜け(単一), k:②起点(単一), f:[③その他特徴...](複数)}・任意。signal.sigDetail={タグ名:{b,k,f}}。
  // 候補はcustom.sigDetails2={タグ名:{b,k,f}}（タグに無ければ旧custom.sigDetails[タグ]を各セクションへ複製表示）。
  // 旧記録(sigDetail[t]=文字列/フラット配列)は③その他特徴(f)として読み込む（_elSigDetailSec・ユーザー決定 2026-07-07）＝保存すると新形式{f:[...]}に置き換わる。
  var _useStateSGD = useState((function() {
    var _src = (initSig.sigDetail && typeof initSig.sigDetail === "object") ? initSig.sigDetail : {};
    var _o = {};
    // フォーム内は分足ごとの段＝{b1,b5,k1,k5,p1,p5,f1,f5}（各配列）2026-10-29h。旧記録は _elSigDetailTf が欄の分足どおりに振り分ける。
    // 基準ラインは1・5分共通＝段キー "b"（合併で読む）2026-10-29j。寄り足ラインの①（起点）は b1/b5。
    Object.keys(_src).forEach(function(_k) { var _tf = _elSigDetailTf(initSig, _k), _e = {}, _has = false, _bSh = _elBShared(custom, _k); _EL_TFS.forEach(function(tf) { ["b", "k", "p", "f"].forEach(function(sk) { if (sk === "b" && _bSh) return; _e[sk + tf] = _tf[tf][sk].slice(); if (_e[sk + tf].length) _has = true; }); }); if (_bSh) { _e.b = _elSigDetailSec(initSig, _k).bs.slice(); if (_e.b.length) _has = true; } if (_has) _o[_k] = _e; });
    return _o;
  })()),
    _useStateSGDA = _slicedToArray(_useStateSGD, 2),
    fSigDetail = _useStateSGDA[0], setFSigDetail = _useStateSGDA[1];
  // 📈 指標線の並び 2026-11-05: 起点の足の時刻・株価（シグナル→分足→{t,p}）と、通過ラインを手で直すモード（シグナル→分足→true）。保存は sigDetail[タグ].kAt / pMan。
  var _useStateKAT = useState(function() { var o = {}, src = (initSig.sigDetail && typeof initSig.sigDetail === "object") ? initSig.sigDetail : {}; Object.keys(src).forEach(function(k) { var v = src[k]; if (v && typeof v === "object" && v.kAt && typeof v.kAt === "object") { var e = {}; _EL_TFS.forEach(function(tf) { var a = v.kAt[tf]; if (a) e[tf] = { t: a.t || "", p: (a.p == null ? "" : String(a.p)) }; }); o[k] = e; } }); return o; }), fKitenAt = _useStateKAT[0], setFKitenAt = _useStateKAT[1];
  var _useStatePMN = useState(function() { var o = {}, src = (initSig.sigDetail && typeof initSig.sigDetail === "object") ? initSig.sigDetail : {}; Object.keys(src).forEach(function(k) { var v = src[k]; if (v && typeof v === "object" && v.pMan && typeof v.pMan === "object") o[k] = Object.assign({}, v.pMan); }); return o; }), fPassMan = _useStatePMN[0], setFPassMan = _useStatePMN[1];
  var _useStateCAL = useState({ st: "idle" }), caLine = _useStateCAL[0], setCaLine = _useStateCAL[1];
  var _caLineReq = useRef(0);
  var _loadCaLine = function(force) {
    var _n = ++_caLineReq.current;
    if (!fStock || !fDate) { setCaLine({ st: "none", msg: "銘柄・日付が未入力" }); return; }
    setCaLine({ st: "loading" });
    _snlLoad(fStock, fDate, custom, !!force).then(function(r) { if (_n === _caLineReq.current) setCaLine(r || { st: "none" }); });
  };
  useEffect(function() { _loadCaLine(false); }, [fStock, fDate]);
  var _SEC_RKS = ["b", "b1", "b5", "k1", "k5", "p1", "p5", "f1", "f5"];   // フォーム状態の段キー（セクション＋分足）2026-10-29h。"b"＝1・5分共通の基準ライン 2026-10-29j
  var _secClone = function(pe) { var o = {}; _SEC_RKS.forEach(function(k) { o[k] = ((pe && pe[k]) || []).slice(); }); return o; };
  var _secAny = function(e) { return _SEC_RKS.some(function(k) { return e && e[k] && e[k].length; }); };
  var _secUnion = function(e, sk) { var o = []; [""].concat(_EL_TFS).forEach(function(tf) { ((e && e[sk + tf]) || []).forEach(function(x) { if (x && o.indexOf(x) < 0) o.push(x); }); }); return o; };
  // ①②③各セクションの分足オーバーライド（フォーム状態）: signal.sigDetail[タグ].bBar/kBar/fBar(number配列)から復元。値=文字列配列["1"/"5"] or null(=分足欄fMinBarsに追従)。2026-07-09。
  var _useStateSCB = useState((function() {
    var _src = (initSig.sigDetail && typeof initSig.sigDetail === "object") ? initSig.sigDetail : {};
    var _rd = function(_val) { if (_val == null) return null; var _a = Array.isArray(_val) ? _val : [_val]; var _out = []; _a.forEach(function(_x) { var _sx = String(_x); if ((_sx === "1" || _sx === "5") && _out.indexOf(_sx) < 0) _out.push(_sx); }); return _out.length ? _out.sort() : null; };
    var _o = {};
    Object.keys(_src).forEach(function(_k) { var _v = _src[_k]; if (!_v || typeof _v !== "object" || Array.isArray(_v)) return; var _b = _rd(_v.bBar), _pp = _rd(_v.pBar), _kk = _rd(_v.kBar), _f = _rd(_v.fBar); if (_b || _pp || _kk || _f) _o[_k] = { b: _b, p: _pp, k: _kk, f: _f }; });
    return _o;
  })()),
    _useStateSCBA = _slicedToArray(_useStateSCB, 2),
    fSecBar = _useStateSCBA[0], setFSecBar = _useStateSCBA[1];
  var _useStateSGE = useState(false),
    _useStateSGEA = _slicedToArray(_useStateSGE, 2),
    fDetEdit = _useStateSGEA[0], setFDetEdit = _useStateSGEA[1];
  // シグナル詳細のドラッグ並び替え（2026-07-06b→セクション対応 2026-07-07c）: Pointer Eventsでチップを掴んで移動（iPadタッチ対応・touchAction:none）。
  // ドラッグ中はfDetOrder={tag,sec,list}で並びをプレビューし、指を離した時にcustom.sigDetails2[tag][sec]へ保存（同一セクション内のみ移動可）。
  // タップ（選択/削除）とは移動量7pxのしきい値で区別・ドラッグ直後のclickは_detMovedRefで1回だけ抑止。
  var _useStateSGO = useState(null),
    _useStateSGOA = _slicedToArray(_useStateSGO, 2),
    fDetOrder = _useStateSGOA[0], setFDetOrder = _useStateSGOA[1];
  var _useStateDTF = useState({}), fDetTf = _useStateDTF[0], setFDetTf = _useStateDTF[1];
  // ①基準ラインの分足（指標線底抜けだけ・_elBTfOne）2026-10-29m: {シグナル: "1"/"5"}。記録の tf に b がある分足から復元
  // 2026-11-20h ①基準ラインの分足は線ごと（ユーザー要望「確定待ちの理由と同じ形」・全シグナルの共通①）: {シグナル: {線: "1"/"5"/"1,5"}}。記録の tf[分足].b から復元。
  var _useStateBTF = useState(function() {
    var _o = {}, _src = (initSig.sigDetail && typeof initSig.sigDetail === "object") ? initSig.sigDetail : {};
    Object.keys(_src).forEach(function(_k) { var _v = _src[_k]; if (!_v || typeof _v !== "object" || !_v.tf) return; var _tf = _elSigDetailTf(initSig, _k), _m = {};
      _EL_TFS.forEach(function(tf) { _tf[tf].b.forEach(function(ln) { _m[ln] = _m[ln] ? _m[ln] + "," + tf : tf; }); });
      if (Object.keys(_m).length) _o[_k] = _m; });
    return _o;
  }), fBTfMap = _useStateBTF[0], setFBTfMap = _useStateBTF[1];
  var _useStateBTP = useState(null), fBTfPop = _useStateBTP[0], setFBTfPop = _useStateBTP[1];   // 2026-11-20t ①の分足ポップアップ {dt, ln}
  // 2026-11-22 シグナルの分足（ユーザー要望「シグナルの選択肢に分足をつける・つけ方は他と同じ」）：signal.sigTf＝{シグナル名: "1"/"5"/"1,5"}。
  //   シグナルのチップを押すと 1分足／5分足／両方 の小窓（選択済みなら変更／外す）。新規は必須。記録の minBar（表の 1分／5分／両分 の札）はこの分足の和で決める。
  var _useStateSTF = useState(function() { var m = initSig.sigTf; return (m && typeof m === "object") ? Object.assign({}, m) : {}; }), fSigTf = _useStateSTF[0], setFSigTf = _useStateSTF[1];
  var _useStateSTP = useState(null), fSigTfPop = _useStateSTP[0], setFSigTfPop = _useStateSTP[1];
  // ①基準ラインの線の分足は、シグナルの分足が1分か5分ならそれに揃える（ユーザー決定・2026-11-22）＝線を押すだけで入り、小窓は出さない。「両方」・未選択のときだけ線ごとに選ぶ（fBTfMap）。
  var _sigTfOne = function(dt) { var v = (fSigTf || {})[dt]; return (v === "1" || v === "5") ? v : null; };
  var _bTfMapOf = function(dt) {
    var v = _sigTfOne(dt);
    if (!v) return (fBTfMap && fBTfMap[dt]) || {};
    var mm = {}; ((fSigDetail && fSigDetail[dt] && fSigDetail[dt].b) || []).forEach(function(ln) { if (ln) mm[ln] = v; }); return mm;
  };
  var _sigTfLbl = function(t) { var a = String((fSigTf || {})[t] || "").split(",").filter(Boolean); return a.length ? (a.length >= 2 ? "1分・5分" : a[0] + "分") : null; };
  var _sigTfChipLbl = function(t, on) { if (!on) return t; var l = _sigTfLbl(t); return l ? t + "(" + l + ")" : React.createElement(React.Fragment, null, t, React.createElement("span", { style: { color: "#DC2626", fontSize: 10 } }, "(分足?)")); };
  var _sigTfPopEl = function(t, on, select, unselect, col) {
    if (fSigTfPop !== t) return null;
    return React.createElement(React.Fragment, null,
      React.createElement("div", { onClick: function() { setFSigTfPop(null); }, style: { position: "fixed", inset: 0, zIndex: 60 } }),
      React.createElement("div", { style: { position: "absolute", top: "100%", left: 0, marginTop: 3, zIndex: 61, display: "flex", alignItems: "center", gap: 4, padding: "5px 6px", background: "#fff", border: "1px solid " + col, borderRadius: 7, boxShadow: "0 3px 10px rgba(0,0,0,0.18)", whiteSpace: "nowrap" } },
        [["1", "1分足"], ["5", "5分足"], ["1,5", "両方"]].map(function(o) { var _cur = on && String((fSigTf || {})[t] || "") === o[0];
          return React.createElement("button", { key: o[0], type: "button", onClick: function() { if (!on) select();
              var _old = _sigTfOne(t);   // 1分/5分 → 両方 にしたら、①の線は今までの分足を初期値に残す
              if (o[0] === "1,5" && _old) setFBTfMap(function(prev) { var mm = Object.assign({}, (prev || {})[t] || {}); ((fSigDetail && fSigDetail[t] && fSigDetail[t].b) || []).forEach(function(ln) { if (ln && !mm[ln]) mm[ln] = _old; }); var o2 = Object.assign({}, prev); o2[t] = mm; return o2; });
              setFSigTf(function(prev) { var m = Object.assign({}, prev); m[t] = o[0]; return m; }); setFSigTfPop(null); },
            style: { padding: "3px 9px", fontSize: 11, fontWeight: 800, borderRadius: 5, cursor: "pointer", border: "1px solid " + col, background: _cur ? col : "#fff", color: _cur ? "#fff" : col } }, o[1]); }),
        on ? React.createElement("button", { type: "button", onClick: function() { unselect(); setFSigTf(function(prev) { var m = Object.assign({}, prev); delete m[t]; return m; }); setFSigTfPop(null); },
          style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, borderRadius: 5, cursor: "pointer", border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C" } }, "外す") : null));
  };
  var _bTfMode = function(_dt, _sc, _tf) { return _sc.key === "b" && !_tf && _elBShared(custom, _dt); };
  var _bTfSet = function(_dt, ln, t) { setFBTfMap(function(prev) { var o = Object.assign({}, prev); var mm = Object.assign({}, o[_dt] || {}); if (t) mm[ln] = t; else delete mm[ln]; o[_dt] = mm; return o; }); };
  // 2026-11-20t 分足は線を押したときのポップアップで選ぶ（ユーザー指示「この形、違くない？」＝B・Cにした理由と同じ形）。ここは未選択の注意だけ。
  var _bLineTfRows = function(_dt, _sc, _tf, _curArr) {
    if (!_bTfMode(_dt, _sc, _tf) || isEdit) return null;
    var _m = _bTfMapOf(_dt);
    if (!(_curArr || []).filter(Boolean).some(function(ln) { return !_m[ln]; })) return null;
    return React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: "#DC2626", marginTop: 4 } }, "(分足?) の線を押して分足を選んでください");
  };
  var _detDragRef = useRef(null);
  var _detMovedRef = useRef(false);
  // ＋追加をインライン入力欄に変更（2026-07-06d）: iPadのホーム画面起動(standalone)ではwindow.prompt/confirmが無反応（即null）になるため、詳細まわりのネイティブダイアログを廃止。
  // fDetAdd={tag,sec,val}=追加/{tag,sec,val,old}=改名（セクション対応 2026-07-07c・値の正本は_detAddValRef・確定時に_fiFlushAll）。編集モード=チップ横に✎(改名・過去記録も一括追従)/×(削除)ミニボタン＝根拠選択肢と同型（2026-07-06e・2タップ削除は廃止）。
  var _useStateSGA = useState(null),
    _useStateSGAA = _slicedToArray(_useStateSGA, 2),
    fDetAdd = _useStateSGAA[0], setFDetAdd = _useStateSGAA[1];
  var _detAddValRef = useRef("");
  var _useStateE19 = useState(initSig.result || ""),
    _useStateE20 = _slicedToArray(_useStateE19, 2),
    fResult = _useStateE20[0], setFResult = _useStateE20[1];
  var _useStateE21 = useState(initSig.plannedPnlSign || "+"),
    _useStateE22 = _slicedToArray(_useStateE21, 2),
    fPlanSign = _useStateE22[0], setFPlanSign = _useStateE22[1];
  var _useStateE23 = useState(initSig.plannedPnl != null ? String(Math.abs(Number(initSig.plannedPnl))) : ""),
    _useStateE24 = _slicedToArray(_useStateE23, 2),
    fPlan = _useStateE24[0], setFPlan = _useStateE24[1];
  var _useStateE25 = useState(initSig.maxPnlSign || "+"),
    _useStateE26 = _slicedToArray(_useStateE25, 2),
    fMaxSign = _useStateE26[0], setFMaxSign = _useStateE26[1];
  var _useStateE27 = useState(initSig.maxPnl != null ? String(Math.abs(Number(initSig.maxPnl))) : ""),
    _useStateE28 = _slicedToArray(_useStateE27, 2),
    fMax = _useStateE28[0], setFMax = _useStateE28[1];
  var _useStateE29 = useState(initSig.reflection || initSig.memo || ""),
    _useStateE30 = _slicedToArray(_useStateE29, 2),
    fReflection = _useStateE30[0], setFReflection = _useStateE30[1];
  
  var _useStateDif = useState(initSig.difficulty || ""),
    _useStateDifA = _slicedToArray(_useStateDif, 2),
    fDifficulty = _useStateDifA[0], setFDifficulty = _useStateDifA[1];
  var _useStateTPD = useState(initSig.tpDifficulty || ""),
    _useStateTPDA = _slicedToArray(_useStateTPD, 2),
    fTpDifficulty = _useStateTPDA[0], setFTpDifficulty = _useStateTPDA[1];
  
  var _useStateOSV = useState(initSig.osVal != null ? String(initSig.osVal) : ""),
    _useStateOSVA = _slicedToArray(_useStateOSV, 2),
    fOsVal = _useStateOSVA[0], setFOsVal = _useStateOSVA[1];
  
  
  var _useStateHP0 = useState(initSig.holdProfit || null),
    _useStateHP0A = _slicedToArray(_useStateHP0, 2),
    fHoldProfit = _useStateHP0A[0], setFHoldProfit = _useStateHP0A[1];
  
  var _useStateHES = useState(initSig.holdExtractSign || "+"),
    _useStateHESA = _slicedToArray(_useStateHES, 2),
    fHoldExtractSign = _useStateHESA[0], setFHoldExtractSign = _useStateHESA[1];
  var _useStateHEV = useState(initSig.holdExtract != null ? String(Math.abs(Number(initSig.holdExtract))) : ""),
    _useStateHEVA = _slicedToArray(_useStateHEV, 2),
    fHoldExtract = _useStateHEVA[0], setFHoldExtract = _useStateHEVA[1];
  
  var _useStateHPS = useState(initSig.holdPnlSign || null),
    _useStateHPSA = _slicedToArray(_useStateHPS, 2),
    fHoldPnlSign = _useStateHPSA[0], setFHoldPnlSign = _useStateHPSA[1];
  var _useStateHPV = useState(initSig.holdPnl != null ? String(Math.abs(Number(initSig.holdPnl))) : ""),
    _useStateHPVA = _slicedToArray(_useStateHPV, 2),
    fHoldPnlVal = _useStateHPVA[0], setFHoldPnlVal = _useStateHPVA[1];
  
  var _useStateHOC = useState(_initHold.hOC != null ? Number(_initHold.hOC) : null),
    _useStateHOCA = _slicedToArray(_useStateHOC, 2),
    fHoldOsConf = _useStateHOCA[0], setFHoldOsConf = _useStateHOCA[1];

  var _useStateHWS = useState(_initHold.hWS || null),
    _useStateHWSA = _slicedToArray(_useStateHWS, 2),
    fHoldWidthSign = _useStateHWSA[0], setFHoldWidthSign = _useStateHWSA[1];
  var _useStateHWV = useState(_initHold.hW != null ? String(Math.abs(Number(_initHold.hW))) : ""),
    _useStateHWVA = _slicedToArray(_useStateHWV, 2),
    fHoldWidthVal = _useStateHWVA[0], setFHoldWidthVal = _useStateHWVA[1];
  var _useStateHHS = useState(_initHold.hHighS || null),
    _useStateHHSA = _slicedToArray(_useStateHHS, 2),
    fHoldHighSign = _useStateHHSA[0], setFHoldHighSign = _useStateHHSA[1];
  var _useStateHHV = useState(_initHold.hHigh != null ? String(Math.abs(Number(_initHold.hHigh))) : ""),
    _useStateHHVA = _slicedToArray(_useStateHHV, 2),
    fHoldHighVal = _useStateHHVA[0], setFHoldHighVal = _useStateHHVA[1];
  // H1/H2期待度state（holdExp/hold2Exp）は廃止 2026-07-06＝次足期待度fNxs（足固定・OS state群の直後）に統一。表示・保存用のfHoldExp/fHold2Expは_epFormState直後に現在EP位置から導出。

  // === Hold2（H2）state — Hold1と同一構成 ===
  var _useStateH2HP = useState(initSig.hold2Profit || null),
    _useStateH2HPA = _slicedToArray(_useStateH2HP, 2),
    fHold2Profit = _useStateH2HPA[0], setFHold2Profit = _useStateH2HPA[1];
  var _useStateH2PS = useState(initSig.hold2PnlSign || null),
    _useStateH2PSA = _slicedToArray(_useStateH2PS, 2),
    fHold2PnlSign = _useStateH2PSA[0], setFHold2PnlSign = _useStateH2PSA[1];
  var _useStateH2PV = useState(initSig.hold2Pnl != null ? String(Math.abs(Number(initSig.hold2Pnl))) : ""),
    _useStateH2PVA = _slicedToArray(_useStateH2PV, 2),
    fHold2PnlVal = _useStateH2PVA[0], setFHold2PnlVal = _useStateH2PVA[1];
  var _useStateH2OC = useState(_initHold.h2OC != null ? Number(_initHold.h2OC) : null),
    _useStateH2OCA = _slicedToArray(_useStateH2OC, 2),
    fHold2OsConf = _useStateH2OCA[0], setFHold2OsConf = _useStateH2OCA[1];
  var _useStateH2WS = useState(_initHold.h2WS || null),
    _useStateH2WSA = _slicedToArray(_useStateH2WS, 2),
    fHold2WidthSign = _useStateH2WSA[0], setFHold2WidthSign = _useStateH2WSA[1];
  var _useStateH2WV = useState(_initHold.h2W != null ? String(Math.abs(Number(_initHold.h2W))) : ""),
    _useStateH2WVA = _slicedToArray(_useStateH2WV, 2),
    fHold2WidthVal = _useStateH2WVA[0], setFHold2WidthVal = _useStateH2WVA[1];
  var _useStateH2HS = useState(_initHold.h2HighS || null),
    _useStateH2HSA = _slicedToArray(_useStateH2HS, 2),
    fHold2HighSign = _useStateH2HSA[0], setFHold2HighSign = _useStateH2HSA[1];
  var _useStateH2HV = useState(_initHold.h2High != null ? String(Math.abs(Number(_initHold.h2High))) : ""),
    _useStateH2HVA = _slicedToArray(_useStateH2HV, 2),
    fHold2HighVal = _useStateH2HVA[0], setFHold2HighVal = _useStateH2HVA[1];
  var _useStateHMemo = useState(initSig.holdMemo || ""), fHoldMemo = _useStateHMemo[0], setFHoldMemo = _useStateHMemo[1];
  var _useStateH2Memo = useState(initSig.hold2Memo || ""), fHold2Memo = _useStateH2Memo[0], setFHold2Memo = _useStateH2Memo[1];

  var _useStateOCSign = useState(initSig.osConfSign || null),
    _useStateOCSignA = _slicedToArray(_useStateOCSign, 2),
    fOsConfSign = _useStateOCSignA[0], setFOsConfSign = _useStateOCSignA[1];
  var _useStateOCVal = useState(initSig.osConfVal != null ? String(initSig.osConfVal) : ""),
    _useStateOCValA = _slicedToArray(_useStateOCVal, 2),
    fOsConfVal = _useStateOCValA[0], setFOsConfVal = _useStateOCValA[1];
  // === EP起算方式: OS足 state（OS1=既存osVal/osConf流用・OS2/3はscheme:2取り込み変換(_initHold)経由）===
  // 次足期待度（足固定・index0..3=OS1..OS4）2026-07-06: 旧 到達期待(os1/2/3Exp)・H1期待(holdExp)・H2期待(hold2Exp)を「その足の引けの判断」1本に統一。
  // 編集ロードは_epNextExpAt（新フィールドnextExp1〜4優先→レガシー導出）＝EP（α）が変わっても入力値は足に残る。OS5は次足が無いのでスロット無し。
  var _stopAutoIdx = (isEdit && initSig.stopHold !== true) ? _elStopBarIdx(initSig, (function() { var _c0 = data.charts && data.charts[initial.stock + "_" + initial.date]; return (_c0 && _c0.cutLine != null) ? _c0.cutLine : 15; })()) : -1;   // 既存記録(目印なし)の損切り足＝次足期待度を×で開く（○へ変えて保存すると以後は持ち続ける）
  var _useStateNxs = useState(function() { var _nx0 = [_epNextExpAt(initSig, 0), _epNextExpAt(initSig, 1), _epNextExpAt(initSig, 2), _epNextExpAt(initSig, 3)]; if (_stopAutoIdx >= 0 && _nx0[_stopAutoIdx] === "○") _nx0[_stopAutoIdx] = "×"; return _nx0; }),
    fNxs = _useStateNxs[0], setFNxs = _useStateNxs[1];
  var _setNx = function(i, v) { setFNxs(function(prev) { var n = prev.slice(); n[i] = v; return n; }); };
  var _useStateO2H = useState(_initHold.os2High != null ? String(_initHold.os2High) : ""), fOs2High = _useStateO2H[0], setFOs2High = _useStateO2H[1];
  var _useStateO2HS = useState(_initHold.os2HighSign || "+"), fOs2HighSign = _useStateO2HS[0], setFOs2HighSign = _useStateO2HS[1];
  var _useStateO2C = useState(_initHold.os2Conf != null ? String(_initHold.os2Conf) : ""), fOs2Conf = _useStateO2C[0], setFOs2Conf = _useStateO2C[1];
  var _useStateO2CS = useState(_initHold.os2ConfSign || null), fOs2ConfSign = _useStateO2CS[0], setFOs2ConfSign = _useStateO2CS[1];
  var _useStateO3H = useState(_initHold.os3High != null ? String(_initHold.os3High) : ""), fOs3High = _useStateO3H[0], setFOs3High = _useStateO3H[1];
  var _useStateO3HS = useState(_initHold.os3HighSign || "+"), fOs3HighSign = _useStateO3HS[0], setFOs3HighSign = _useStateO3HS[1];
  var _useStateO3C = useState(_initHold.os3Conf != null ? String(_initHold.os3Conf) : ""), fOs3Conf = _useStateO3C[0], setFOs3Conf = _useStateO3C[1];
  var _useStateO3CS = useState(_initHold.os3ConfSign || null), fOs3ConfSign = _useStateO3CS[0], setFOs3ConfSign = _useStateO3CS[1];
  
  var _useStateEWSign = useState(null),
    _useStateEWSignA = _slicedToArray(_useStateEWSign, 2),
    fEstWidthSign = _useStateEWSignA[0], setFEstWidthSign = _useStateEWSignA[1];
  var _useStateEWVal = useState(""),
    _useStateEWValA = _slicedToArray(_useStateEWVal, 2),
    fEstWidthVal = _useStateEWValA[0], setFEstWidthVal = _useStateEWValA[1];
  
  var _useStateTT = useState(initSig.tradeType || "空売"),
    _useStateTTA = _slicedToArray(_useStateTT, 2),
    fTradeType = _useStateTTA[0], setFTradeType = _useStateTTA[1];
  
  var _useStateRPLS = useState(initSig.realizedPnlSign || "+"),
    _useStateRPLSA = _slicedToArray(_useStateRPLS, 2),
    fRealSign = _useStateRPLSA[0], setFRealSign = _useStateRPLSA[1];
  var _useStateRPL = useState(initSig.realizedPnl != null ? String(Math.abs(Number(initSig.realizedPnl))) : ""),
    _useStateRPLA = _slicedToArray(_useStateRPL, 2),
    fReal = _useStateRPLA[0], setFReal = _useStateRPLA[1];
  
  var _useStatePIN = useState(initSig.priceIn || ""),
    _useStatePINA = _slicedToArray(_useStatePIN, 2),
    fPriceIn = _useStatePINA[0], setFPriceIn = _useStatePINA[1];
  var _useStatePOUT = useState(initSig.priceOut || ""),
    _useStatePOUTA = _slicedToArray(_useStatePOUT, 2),
    fPriceOut = _useStatePOUTA[0], setFPriceOut = _useStatePOUTA[1];
  
  var _useStateSH = useState(initSig.shares != null ? String(initSig.shares) : "100"),
    _useStateSHA = _slicedToArray(_useStateSH, 2),
    fShares = _useStateSHA[0], setFShares = _useStateSHA[1];
  var _useStateTA = useState(initSig.tradeAlpha != null ? String(initSig.tradeAlpha) : ""),
    _useStateTAA = _slicedToArray(_useStateTA, 2),
    fTradeAlpha = _useStateTAA[0], setFTradeAlpha = _useStateTAA[1];
  // α値: 基本α値＋追加α値＝合計α値（合計＝採用α＝signal.alphaVal）2026-06-21。基本/追加は記録固有でbaseAlphaVal/addAlphaValに保存。
  // 既存記録は基本α=旧採用α(alphaVal)・追加α=0で初期化（合計＝従来値で不変）。分足(minBar) 欄は一旦廃止後2026-06-24に再導入（下記fMinBar・エントリーシグナルの上にボタン選択1/5）。水準線levelPriceは2026-06-22にOS見出しの右へ再導入＝下記fLevelPrice。
  var _useStateBA = useState(initSig.baseAlphaVal != null ? String(initSig.baseAlphaVal) : (initSig.alphaVal != null ? String(initSig.alphaVal) : "")),
    _useStateBAA = _slicedToArray(_useStateBA, 2),
    fBaseAlpha = _useStateBAA[0], setFBaseAlpha = _useStateBAA[1];
  // VAP値（8/20以降の記録のα値の後継 2026-10-04）: 手入力のみ。signal.vapVal に保存。
  var _useStateVAP = useState(initSig.vapVal != null ? String(initSig.vapVal) : (isEdit ? "" : "0")),   // 新規記録のVAP値は既定0円 2026-10-08（ユーザー指示）。編集で未入力(VAP未設定)の記録は空のまま＝入れ直してもらう
    _useStateVAPA = _slicedToArray(_useStateVAP, 2),
    fVap = _useStateVAPA[0], setFVap = _useStateVAPA[1];
  // VAP補正 2026-10-19: 新規＝設定の補正値（custom.vapAdj）／編集＝その記録の補正（未反映の記録は0のまま＝開いただけで補正は付かない）。採用VAP＝読み値(fVap)＋補正。
  var _useStateVADJ = useState(isEdit ? _vapAdjOf(initSig) : _vapAdjSetting(data)), fVapAdj = _useStateVADJ[0], setFVapAdj = _useStateVADJ[1];
  // RN補正 2026-11-12: null＝自動（新規のみ・EPがRNなら設定 custom.rnAdj の値）／数値＝手で決めた値（編集は記録の値のまま＝自動では付けない）。
  var _useStateRNADJ = useState(isEdit ? _rnAdjOf(initSig) : null), fRnAdj = _useStateRNADJ[0], setFRnAdj = _useStateRNADJ[1];
  var _vapExAutoRef = useRef(null);   // 例外で自動的に0にしたときの元の補正（条件が外れたら戻す）
  // ライン併存ルール（〇×独立欄 2026-07-08g）: signal.lineCoexist(boolean)。〇で基本α欄へ1を自動入力（下のeffect）。新規=×（false）。旧「併存ライン/ライン併存」チップ検知はmigrateDataで本フラグへ移行。
  var _useStateLC = useState(initSig.lineCoexist === true),
    _useStateLCA = _slicedToArray(_useStateLC, 2),
    fLineCoexist = _useStateLCA[0], setFLineCoexist = _useStateLCA[1];
  // 水準線値（OS見出しの右・記録用の参考値＝OS値は水準線比なので基準の実価格を残す。損益計算には不使用。旧levelPrice欄を再導入 2026-06-22）。
  var _useStateLP = useState(initSig.levelPrice != null ? String(initSig.levelPrice) : ""),
    _useStateLPA = _slicedToArray(_useStateLP, 2),
    fLevelPrice = _useStateLPA[0], setFLevelPrice = _useStateLPA[1];
  // 📈 通過ラインの自動入力 2026-11-05（ユーザー決定）: 起点・起点の足の時刻・株価・水準線・記録時刻のどれかを変えたら、その分足の通過ラインを自動計算で入れ替える。
  //   開いた直後（初回）は書き換えない＝過去記録の手入力はそのまま。CA の読み込み前に変わった分は、読めた時点で入れる。「✎ 手で直す」中（fPassMan）は触らない。
  var _passSigRef = useRef(null), _passPendRef = useRef({});
  var _kitenNamesOf = function(t, tf) { var kk = _elKitenKey(custom, t); return (((fSigDetail || {})[t] || {})[kk + tf] || []).filter(Boolean); };
  var _passAutoOf = function(t, tf) { return _snlPassAuto(caLine, tf, fTime, fLevelPrice, _kitenNamesOf(t, tf), ((fKitenAt || {})[t] || {})[tf], Array.isArray(custom.sigKitenList) ? custom.sigKitenList : []); };
  var _applyPassAuto = function(t, tf) {
    var r = _passAutoOf(t, tf); if (!r.ok) return false;
    setFSigDetail(function(prev) { var e = _secClone(prev[t]); if ((e["p" + tf] || []).join("|") === r.names.join("|")) return prev; e["p" + tf] = r.names.slice(); var o = Object.assign({}, prev); o[t] = e; return o; });
    return true;
  };
  useEffect(function() {
    var sig = {};
    fTags.forEach(function(t) { _EL_TFS.forEach(function(tf) { var a = ((fKitenAt || {})[t] || {})[tf] || {}; sig[t + "\u0001" + tf] = [_kitenNamesOf(t, tf).join(","), a.t || "", a.p || "", fLevelPrice, fTime].join("#"); }); });
    var prev = _passSigRef.current; _passSigRef.current = sig;
    if (prev == null) return;
    Object.keys(sig).forEach(function(k) {
      if (prev[k] === sig[k]) return;   // 2026-11-11l 新しく選んだシグナル（prev に無いキー）も計算する＝旧: undefined を飛ばしていて、他の欄を触るまで通過ラインが出なかった
      var pp = k.split("\u0001"); if (((fPassMan || {})[pp[0]] || {})[pp[1]]) return;
      if (caLine.st !== "ok") { _passPendRef.current[k] = true; return; }
      _applyPassAuto(pp[0], pp[1]);
    });
  }, [fSigDetail, fKitenAt, fLevelPrice, fTime, fTags.join("\u0001")]);
  // ②起点・③通過ライン（起点の足・手で直す含む）は選択中の全シグナルで同じにする 2026-11-09（ユーザー指示・①基準ラインは別々）。
  //   どれか1つで変えたら他にも写す・あとから足したシグナルには既存のシグナルから写す。開いた直後は書き換えない。
  var _kpSyncRef = useRef(null);
  useEffect(function() {
    var tags = fTags.filter(function(t) { var kk = _elKitenKey(custom, t); return _elSigSecs(data, t).some(function(sc) { return sc.key === kk; }); });
    var snap = function(t) { var kk = _elKitenKey(custom, t), e = (fSigDetail || {})[t] || {}, a = (fKitenAt || {})[t] || {}, pm = (fPassMan || {})[t] || {}; return JSON.stringify(_EL_TFS.map(function(tf) { return [e[kk + tf] || [], e["p" + tf] || [], a[tf] || null, !!pm[tf]]; })); };
    var cur = {}; tags.forEach(function(t) { cur[t] = snap(t); });
    var prev = _kpSyncRef.current; _kpSyncRef.current = cur;
    if (prev == null || tags.length < 2) return;
    var src = null, targets;
    tags.forEach(function(t) { if (src == null && prev[t] != null && prev[t] !== cur[t]) src = t; });
    if (src != null) targets = tags.filter(function(t) { return t !== src; });
    else { targets = tags.filter(function(t) { return prev[t] == null; }); src = tags.filter(function(t) { return prev[t] != null; })[0]; }
    if (src == null) return;
    targets = targets.filter(function(t) { return cur[t] !== cur[src]; });
    if (!targets.length) return;
    var kS = _elKitenKey(custom, src), eS = (fSigDetail || {})[src] || {}, aS = (fKitenAt || {})[src] || {}, pmS = (fPassMan || {})[src] || {};
    setFSigDetail(function(pv) { var o = Object.assign({}, pv); targets.forEach(function(t) { var kT = _elKitenKey(custom, t), hasP = _elSigSecs(data, t).some(function(sc) { return sc.key === "p"; }), e = _secClone(pv[t]); _EL_TFS.forEach(function(tf) { e[kT + tf] = (eS[kS + tf] || []).slice(); if (hasP) e["p" + tf] = (eS["p" + tf] || []).slice(); }); o[t] = e; }); return o; });
    setFKitenAt(function(pv) { var o = Object.assign({}, pv); targets.forEach(function(t) { var n = {}; _EL_TFS.forEach(function(tf) { if (aS[tf]) n[tf] = Object.assign({}, aS[tf]); }); o[t] = n; }); return o; });
    setFPassMan(function(pv) { var o = Object.assign({}, pv); targets.forEach(function(t) { var n = {}; _EL_TFS.forEach(function(tf) { if (pmS[tf]) n[tf] = true; }); o[t] = n; }); return o; });
  }, [fSigDetail, fKitenAt, fPassMan, fTags.join("\u0001")]);
  // 起点の足の時刻・株価をセット（タップ・入力の共通）
  var _setKitenAt = function(t, tf, patch) { setFKitenAt(function(prev) { var o = Object.assign({}, prev); o[t] = Object.assign({}, o[t] || {}); o[t][tf] = Object.assign({ t: "", p: "" }, o[t][tf] || {}, patch); return o; }); };
  var _kitenHasNone = function(t, tf) { return _kitenNamesOf(t, tf).indexOf(_EL_PASS_NONE) >= 0; };
  // 起点の足の時刻（無しなら株価も）入力欄。新規は必須（ユーザー決定）。チャートの足をタップしても入る。
  // 起点の足の時刻を合わせる（◀▶＝1本ずつ・数字打ち）。起点が「無し」なら株価もその足の実体の安値に（手でも直せる）
  var _kitenBodyLow = function(b) { return String(_snlR(Math.min(b.o, b.c))); };
  // 2026-11-11k 起点に「無し」を選んだ時点で、起点の足が決まっていて株価が空なら、その足の実体の安値を入れる（ユーザー指示・手で直した値は上書きしない）。
  var _kitenAutoDone = useRef({});   // 「タグ|分足|足の時刻」ごとに1回だけ（手で消して打ち直すときに入れ直さない）
  useEffect(function() {
    if (!caLine || caLine.st !== "ok") return;
    var fills = [];
    (fTags || []).forEach(function(t) {
      _EL_TFS.forEach(function(tf) {
        if (!_kitenHasNone(t, tf)) return;
        var a = ((fKitenAt || {})[t] || {})[tf] || {};
        var _dk = t + "|" + tf + "|" + a.t;
        if (!a.t || _kitenAutoDone.current[_dk]) return;
        _kitenAutoDone.current[_dk] = 1;
        if (a.p !== "" && a.p != null) return;
        var bs = _snlBars(caLine, tf), i = _snlIdxAt(bs, a.t, tf);
        if (i >= 0 && bs[i]) fills.push([t, tf, _kitenBodyLow(bs[i])]);
      });
    });
    fills.forEach(function(x) { _setKitenAt(x[0], x[1], { p: x[2] }); });
  }, [fSigDetail, fKitenAt, caLine, fTags]);
  // 2026-11-25 起点の足を選んだ／変えたら、その足の下ヒゲが触れている線を起点に自動で選ぶ（ユーザー指示）。手で変えるのは自由・開いただけでは変えない。
  //   指標線（EMA・VWAP・POC＝その足の値）：安値≦線＋5円 かつ 線≦実体の下端。RN（大RN＝100円単位・中RN＝50円単位）：安値≦RN＋10円 かつ RN≦実体の下端。
  //   当てはまるもの全部・無ければ「無し」（起点の株価＝その足の実体の安値）。候補は起点の共通リスト custom.sigKitenList の中の名前だけ。
  var _kitenAutoNames = function(tf, tm) {
    var bars = _snlBars(caLine, tf), i = _snlIdxAt(bars, tm, tf); if (i < 0 || !bars[i]) return null;
    var b = bars[i], lo = Number(b.l), bodyLo = Math.min(Number(b.o), Number(b.c)); if (isNaN(lo) || isNaN(bodyLo)) return null;
    var vals = _snlVals(caLine, tf, i), list = Array.isArray(custom.sigKitenList) ? custom.sigKitenList : ["200EMA", "50EMA", "22EMA", "9EMA", "VWAP", "大RN", "中RN", "POC"], out = [];
    list.forEach(function(n) {
      if (!n || n === _EL_PASS_NONE || out.indexOf(n) >= 0) return;
      var st = _snlRnStep(n);
      if (st) { for (var x = Math.ceil((lo - 10 - st.o) / st.s) * st.s + st.o; x <= bodyLo; x += st.s) { if (lo <= x + 10) { out.push(n); break; } } return; }
      var v = _snlNameVal(vals, n); if (v != null && !isNaN(Number(v)) && Number(v) <= bodyLo && lo <= Number(v) + 5) out.push(n);
    });
    return { names: out.length ? out : [_EL_PASS_NONE], bodyLow: _kitenBodyLow(b) };
  };
  var _kitenTRef = useRef(null);
  useEffect(function() {
    if (!caLine || caLine.st !== "ok") return;
    var cur = {};
    (fTags || []).forEach(function(t) { _EL_TFS.forEach(function(tf) { var a = ((fKitenAt || {})[t] || {})[tf] || {}; cur[t + "\u0001" + tf] = a.t || ""; }); });
    var prev = _kitenTRef.current; _kitenTRef.current = cur;
    if (prev == null) return;   // 開いた直後（読み込み完了時）は変えない
    var ups = [];
    Object.keys(cur).forEach(function(k) {
      if (prev[k] == null || prev[k] === cur[k] || !cur[k]) return;
      var pp = k.split("\u0001"), r = _kitenAutoNames(pp[1], cur[k]); if (r) ups.push({ t: pp[0], tf: pp[1], r: r });
    });
    if (!ups.length) return;
    setFSigDetail(function(pv) {
      var o = Object.assign({}, pv);
      ups.forEach(function(u) { var kk = _elKitenKey(custom, u.t), e = Object.assign({}, o[u.t] || {}); e[kk + u.tf] = u.r.names.slice(); o[u.t] = e; });
      return o;
    });
    ups.forEach(function(u) { if (u.r.names[0] === _EL_PASS_NONE) _setKitenAt(u.t, u.tf, { p: u.r.bodyLow }); });
  }, [fKitenAt, caLine, fTags]);
  // 2026-11-11l 新規記録で起点の足が未選択なら「シグナルの1つ前の確定足」を既定に入れる（ユーザー決定）。起点が「無し」ならその足の実体の安値も。
  //   自動で入れた足のままなら、記録の時刻を変えたときに追従する。手で選んだ足・手で直した株価は触らない。編集（過去記録）では何もしない。
  var _kitenDefRef = useRef({});
  useEffect(function() {
    if (isEdit || !caLine || caLine.st !== "ok") return;
    var patches = [];
    (fTags || []).forEach(function(t) {
      _EL_TFS.forEach(function(tf) {
        if (!_kitenNamesOf(t, tf).length) return;
        var k = t + "|" + tf, a = ((fKitenAt || {})[t] || {})[tf] || {}, d = _kitenDefRef.current[k] || {};
        if (a.t && a.t !== d.t) return;   // 手で選んだ足
        var bs = _snlBars(caLine, tf), si = _snlIdxAt(bs, fTime, tf); if (si < 1 || !bs[si - 1]) return;
        var bb = bs[si - 1], patch = {};
        if (a.t !== bb.t) patch.t = bb.t;
        if (_kitenHasNone(t, tf)) { var lo = _kitenBodyLow(bb); if ((a.p === "" || a.p == null || a.p === d.p) && a.p !== lo) patch.p = lo; d.p = lo; }
        d.t = bb.t; _kitenDefRef.current[k] = d;
        if (Object.keys(patch).length) patches.push([t, tf, patch]);
      });
    });
    patches.forEach(function(x) { _setKitenAt(x[0], x[1], x[2]); });
  }, [fSigDetail, fKitenAt, caLine, fTime, fTags]);
  var _kitenSetTime = function(t, tf, v) {
    var patch = { t: v };
    if (_kitenHasNone(t, tf)) { var bs = _snlBars(caLine, tf), i = _snlIdxAt(bs, v, tf); if (i >= 0 && bs[i]) patch.p = _kitenBodyLow(bs[i]); }
    _setKitenAt(t, tf, patch);
  };
  var _kitenStep = function(t, tf, dir) {
    var a = ((fKitenAt || {})[t] || {})[tf] || {}, bs = _snlBars(caLine, tf);
    if (bs.length) {
      var i = a.t ? _snlIdxAt(bs, a.t, tf) : -1;
      if (i < 0) { var si = _snlIdxAt(bs, fTime, tf); i = (si > 0 ? si - 1 : bs.length - 1) - dir; }   // 未入力なら最初はシグナルの1つ前の足
      i = Math.max(0, Math.min(bs.length - 1, i + dir));
      var b = bs[i], patch = { t: b.t }; if (_kitenHasNone(t, tf)) patch.p = _kitenBodyLow(b);
      _setKitenAt(t, tf, patch); return;
    }
    var m = _snlTm(a.t); if (m == null) m = _snlTm(fTime); if (m == null) return;
    var st = tf === "5" ? 5 : 1; m = m - (m % st) + dir * st;
    _setKitenAt(t, tf, { t: _snlHm(Math.max(0, Math.min(1439, m))) });
  };
  var _kitenBarLabel = function(v, tf) {
    var m = _snlTm(v); if (m == null) return "未選択";
    var st = tf === "5" ? 5 : 1; m = m - (m % st); var e = m + st, s0 = _snlHm(m), e0 = _snlHm(e);
    return s0 + "～" + (Math.floor(m / 60) === Math.floor(e / 60) ? e0.slice(-2) : e0);
  };
  var _kitenInputs = function(t, tf) {
    var a = ((fKitenAt || {})[t] || {})[tf] || {}, none = _kitenHasNone(t, tf);
    var stepBtn = function(dir) { return React.createElement("button", { type: "button", onClick: function() { _kitenStep(t, tf, dir); }, title: dir < 0 ? "1本前の足" : "1本後の足", style: { padding: "2px 7px", fontSize: 11, lineHeight: "16px", border: "1px solid #BAE6FD", borderRadius: 5, background: "#F0F9FF", color: "#0369A1", cursor: "pointer", fontWeight: 700 } }, dir < 0 ? "◀" : "▶"); };
    var inp = function(val, ph, w, on) { return React.createElement("input", { type: "text", inputMode: "decimal", value: val || "", placeholder: ph, onChange: function(e) { on(String(e.target.value).replace(/[０-９：．]/g, function(c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })); }, style: { width: w, padding: "3px 6px", fontSize: 12, border: "1px solid #E7D9C4", borderRadius: 5 } }); };
    return React.createElement("div", { key: "kat" + tf, style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", margin: "0 0 6px" } },
      React.createElement("span", { style: { fontSize: 10, color: "#0369A1", fontWeight: 700 } }, "起点の足"),
      React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 2 } }, stepBtn(-1), React.createElement("span", { style: { minWidth: 92, textAlign: "center", padding: "3px 6px", fontSize: 12, fontWeight: 700, border: "1px solid #E7D9C4", borderRadius: 5, background: "#fff", color: _snlTm(a.t) == null ? "#A8A29E" : "#1F2937", whiteSpace: "nowrap" } }, _kitenBarLabel(a.t, tf)), stepBtn(1)),
      none ? React.createElement("span", { style: { fontSize: 10, color: "#0369A1", fontWeight: 700, marginLeft: 4 } }, "起点の株価") : null,
      none ? inp(a.p, "6489", 70, function(v) { _setKitenAt(t, tf, { p: v }); }) : null,
      !isEdit ? React.createElement("span", { style: { fontSize: 9, color: "#DC2626", fontWeight: 800 } }, "必須") : null,
      caLine.st === "ok" ? React.createElement("span", { style: { fontSize: 9, color: "#94A3B8" } }, "チャートの足をタップでも入ります") : null);
  };
  // ミニチャート＋縦の並び（その分足）
  // 並び（基準ライン ↑ 通過ライン ↑ 起点）＝③通過ラインの欄に出す（2026-11-07 ユーザー指定）
  var _snlPassInfo = function(t, tf, cur) {
    if (caLine.st !== "ok") return null;
    var bars = _snlBars(caLine, tf), si = _snlIdxAt(bars, fTime, tf); if (si < 0) return null;
    var a = ((fKitenAt || {})[t] || {})[tf] || {}, r = _passAutoOf(t, tf), man = !!((fPassMan[t] || {})[tf]);
    var snapVals = _snlVals(caLine, tf, si - 1);
    var pNow = ((cur || {})["p" + tf] || []).filter(Boolean);
    var pass = pNow.filter(function(n) { return n !== _EL_PASS_NONE; }).map(function(n) { var hit = r.ok ? r.list.filter(function(x) { return x.n === n; })[0] : null; return { n: n, v: hit ? hit.v : _snlNameVal(snapVals, n) }; });
    var ktK = _elKitenKey(custom, t), secsB = _elSigSecs(data, t).filter(function(x) { return x.key === "b"; })[0];
    var bNames = (ktK === "b" || !secsB) ? [] : (((cur || {}).b || []).concat((cur || {})["b" + tf] || [])).filter(Boolean);
    var kp = r.ok ? r.kp : (a.p !== "" && a.p != null && !isNaN(Number(a.p)) ? Number(a.p) : null);
    // 2026-11-25 起点が複数のときは線ごとの値（_snlPassAuto と同じ求め方：RN＝起点の足の安値に一番近いRN・指標線＝起点の足の値）
    var kList = null, kNs = _kitenNamesOf(t, tf).filter(function(n) { return n !== _EL_PASS_NONE; });
    if (kNs.length > 1) {
      var ki = a.t ? _snlIdxAt(bars, a.t, tf) : -1, kb = bars[ki >= 0 ? ki : si], kv = _snlVals(caLine, tf, ki >= 0 ? ki : si);
      kList = kNs.map(function(n) { var st = _snlRnStep(n), v = null; if (st) { if (kb && kb.l != null) v = Math.round((kb.l - st.o) / st.s) * st.s + st.o; } else v = _snlNameVal(kv, n); return { n: n, v: v }; });
      kList.sort(function(x, y) { return (y.v == null ? -Infinity : y.v) - (x.v == null ? -Infinity : x.v); });
    }
    return { bars: bars, si: si, a: a, r: r, man: man, pNow: pNow, pass: pass, ktK: ktK, secsB: secsB, bNames: bNames, kp: kp, kList: kList, differ: !man && r.ok && pNow.join("|") !== r.names.join("|") };
  };
  var _snlFlowBlock = function(t, tf, cur) {
    var I = _snlPassInfo(t, tf, cur); if (!I) return null;
    var r = I.r, man = I.man, differ = I.differ;
    return React.createElement("div", { key: "flow" + tf, style: { flexBasis: "100%", margin: "2px 0 4px" } },
      _snlFlowNode({ bNames: I.bNames, bShow: !!I.secsB && I.ktK !== "b", level: fLevelPrice, pass: I.pass, passNone: I.pNow.length === 1 && I.pNow[0] === _EL_PASS_NONE, kNames: _kitenNamesOf(t, tf), kList: I.kList, kPrice: I.kp, kTime: I.a.t }),
      differ ? React.createElement("div", { style: { fontSize: 10, color: "#B45309", marginTop: 6 } }, "自動計算（" + r.names.join("→") + "）と違います ",
        React.createElement("button", { type: "button", onClick: function() { _applyPassAuto(t, tf); }, style: { fontSize: 9.5, padding: "1px 6px", border: "1px solid #FDBA74", borderRadius: 5, background: "#FFF7ED", color: "#9A3412", cursor: "pointer" } }, "自動に置き換える")) : null,
      man ? React.createElement("button", { type: "button", onClick: function() { setFPassMan(function(pv) { var o = Object.assign({}, pv); o[t] = Object.assign({}, o[t] || {}); delete o[t][tf]; return o; }); _applyPassAuto(t, tf); }, style: { marginTop: 6, fontSize: 9.5, padding: "1px 7px", border: "1px solid #86EFAC", borderRadius: 5, background: "#F0FDF4", color: "#15803D", cursor: "pointer" } }, "↺ 通過ラインを自動に戻す") : null);
  };
  var _snlPanel = function(t, tf, cur, extra) {   // extra＝右の列に入れる ②起点・時刻・③通過ライン（並びは③の中）
    if (caLine.st !== "ok") return null;
    var bars = _snlBars(caLine, tf), si = _snlIdxAt(bars, fTime, tf);
    if (si < 0) return React.createElement(React.Fragment, null, React.createElement("div", { style: { fontSize: 10, color: "#B45309", margin: "2px 0 6px" } }, fTime ? "記録の時刻（" + fTime + "）の足が CA のチャートにありません" : "記録の時刻を入れるとチャートが出ます"), extra);
    var I = _snlPassInfo(t, tf, cur);
    return React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap", margin: "2px 0 6px" } },
      React.createElement(_SnLineChart, { bars: bars, sigIdx: si, tf: tf, level: fLevelPrice, kitenT: I.a.t, kitenP: I.kp, passVals: I.pass.map(function(x) { return x.v; }).filter(function(v) { return v != null; }), w: 400, h: 360,
        onPick: function(b) { _setKitenAt(t, tf, _kitenHasNone(t, tf) ? { t: b.t, p: String(_snlR(Math.min(b.o, b.c))) } : { t: b.t }); } }),
      React.createElement("div", { style: { flex: "1 1 260px", minWidth: 0 } }, extra));
  };
  useEffect(function() {
    if (caLine.st !== "ok") return;
    Object.keys(_passPendRef.current).forEach(function(k) { var pp = k.split("\u0001"); if (!(((fPassMan || {})[pp[0]] || {})[pp[1]])) _applyPassAuto(pp[0], pp[1]); });
    _passPendRef.current = {};
  }, [caLine]);
  // 分足（1分足/5分足を複数選択可。記録固有=signal.minBar=number配列[1]/[5]/[1,5]。旧形式の単一numberも読む。2026-06-18実装→α節改修で一旦廃止→2026-06-24再導入→24複数選択化）。
  var _useStateMB = useState(function() { var mb = initSig.minBar; var arr = Array.isArray(mb) ? mb : (mb != null ? [mb] : []); var out = []; for (var i = 0; i < arr.length; i++) { var v = String(arr[i]); if ((v === "1" || v === "5") && out.indexOf(v) < 0) out.push(v); } return out; }),
    _useStateMBA = _slicedToArray(_useStateMB, 2),
    fMinBars = _useStateMBA[0], setFMinBars = _useStateMBA[1];
  // ①②③各セクションの分足: 実効値（オーバーライドがあればそれ・無ければ分足欄fMinBarsに追従）2026-07-09。
  var _secBarEff = function(_tag, _sk) { var _sb = fSecBar && fSecBar[_tag]; var _ov = _sb ? _sb[_sk] : null; return (_ov != null) ? _ov : fMinBars; };
  var _secBarFollowing = function(_tag, _sk) { var _sb = fSecBar && fSecBar[_tag]; return !(_sb && _sb[_sk] != null); };
  // トグル: 実効値から1/5を反転。結果が分足欄と一致したら追従(null)へ戻す＝分足欄変更に再追従。
  var _toggleSecBar = function(_tag, _sk, _v) {
    setFSecBar(function(_prev) {
      var _o = Object.assign({}, _prev);
      var _cur = _o[_tag] ? Object.assign({}, _o[_tag]) : { b: null, p: null, k: null, f: null };
      var _eff = (_cur[_sk] != null) ? _cur[_sk] : fMinBars;
      var _next = (_eff.indexOf(_v) >= 0) ? _eff.filter(function(_x) { return _x !== _v; }) : _eff.concat([_v]);
      _next = _next.slice().sort();
      var _mb = (fMinBars || []).slice().sort();
      var _same = _next.length === _mb.length && _next.every(function(_x, _i) { return _x === _mb[_i]; });
      _cur[_sk] = _same ? null : _next;
      _o[_tag] = _cur;
      return _o;
    });
  };
  var _useStateADA = useState(initSig.specialAlpha != null ? String(initSig.specialAlpha) : ""),
    _useStateADAA = _slicedToArray(_useStateADA, 2),
    fSpecialAlpha = _useStateADAA[0], setFSpecialAlpha = _useStateADAA[1];
  // 採用α値の選択（2026-07-13 応用α化）: "base"＝基本α／"special"＝応用α。signal.specialUsed(bool)に保存（specialUsed===true→"special"）。
  // 初期化: 既存の応用記録は"special"、それ以外（通常記録・新規）は"base"（既定＝基本α）。旧3状態(○/×/未選択)は廃止＝×・未選択はいずれも通常＝"base"。
  var _initAlphaKind = (initSig.specialUsed === true) ? "special" : "base";
  var _useStateAAU = useState(_initAlphaKind),
    _useStateAAUA = _slicedToArray(_useStateAAU, 2),
    fAlphaKind = _useStateAAUA[0], setFAlphaKind = _useStateAAUA[1];
  // 追加α〇の「根拠」（複数選択可＝指標線支え/底抜け前足浮き/その他＋ユーザー追加。signal.specialReasons[]に保存・旧addAlphaReason(文字列)も読む）2026-06-22→22d複数選択化。
  // 初期化: 保存配列をマスター内(プリセット選択)とマスター外(その他テキスト)に分ける。
  var _reasonMasterInit = (data && data.custom && Array.isArray(data.custom.specialReasons)) ? data.custom.specialReasons : _DEF_SPECIAL_REASONS;
  var _savedReasons = Array.isArray(initSig.specialReasons) ? initSig.specialReasons.filter(function(x) { return x; }) : [];
  var _initPresets = _savedReasons.filter(function(x) { return _reasonMasterInit.indexOf(x) >= 0; });
  var _initOthers = _savedReasons.filter(function(x) { return _reasonMasterInit.indexOf(x) < 0; });
  var _useStateARS = useState(_initPresets),
    _useStateARSA = _slicedToArray(_useStateARS, 2),
    fAddReasons = _useStateARSA[0], setFAddReasons = _useStateARSA[1];
  var _useStateAOO = useState(_initOthers.length > 0),
    _useStateAOOA = _slicedToArray(_useStateAOO, 2),
    fOtherOn = _useStateAOOA[0], setFOtherOn = _useStateAOOA[1];
  var _useStateARO = useState(_initOthers.join(" / ")),
    _useStateAROA = _slicedToArray(_useStateARO, 2),
    fAddReasonOther = _useStateAROA[0], setFAddReasonOther = _useStateAROA[1];
  var _useStateRMG = useState(false),
    _useStateRMGA = _slicedToArray(_useStateRMG, 2),
    fReasonMgr = _useStateRMGA[0], setFReasonMgr = _useStateRMGA[1];
  // 根拠選択肢のドラッグ並び替え＋インライン追加/改名（2026-07-06e）: window.promptはiPad(standalone)で無反応のため廃止し、シグナル詳細チップと同方式へ統一。
  // 並び=custom.specialReasonsの配列順（未設定時は既定配列を実体化して保存）・fRsnInput={val}=追加/{old,val}=改名・値の正本は_rsnValRef（確定時_fiFlushAll）。
  var _useStateRSO = useState(null),
    _useStateRSOA = _slicedToArray(_useStateRSO, 2),
    fRsnOrder = _useStateRSOA[0], setFRsnOrder = _useStateRSOA[1];
  var _rsnDragRef = useRef(null);
  var _rsnMovedRef = useRef(false);
  var _useStateRSI = useState(null),
    _useStateRSIA = _slicedToArray(_useStateRSI, 2),
    fRsnInput = _useStateRSIA[0], setFRsnInput = _useStateRSIA[1];
  var _rsnValRef = useRef("");
  // 浮き足加算α値（底抜け水準線OS選択時のみ表示）: 〇×＋前足浮き値（円・生値）。signal.ukiUsed/ukiValに保存・実効加算=floor(値/2)。旧数値根拠欄(addAlphaReasonVal)の後継 2026-07-03。
  // 初期化: ukiUsed===true→〇・それ以外(false/未設定/旧記録)→×。
  var _useStateUKU = useState(initSig.ukiUsed === true ? "○" : "×"),
    _useStateUKUA = _slicedToArray(_useStateUKU, 2),
    fUkiUsed = _useStateUKUA[0], setFUkiUsed = _useStateUKUA[1];
  var _useStateUKV = useState(initSig.ukiVal != null ? String(initSig.ukiVal) : ""),
    _useStateUKVA = _slicedToArray(_useStateUKV, 2),
    fUkiVal = _useStateUKVA[0], setFUkiVal = _useStateUKVA[1];
  // 底抜け前足の価格（2026-07-21）: 浮き値＝max(0, 前足−底抜けライン[=水準線fLevelPrice])を下のuseEffectでfUkiValへ自動計算。前足空なら据え置き（過去記録は保存済みukiValを維持）。signal.ukiPrevBarに内訳保存。
  var _useStateUKPB = useState(initSig.ukiPrevBar != null ? String(initSig.ukiPrevBar) : ""),
    _useStateUKPBA = _slicedToArray(_useStateUKPB, 2),
    fUkiPrev = _useStateUKPBA[0], setFUkiPrev = _useStateUKPBA[1];
  // 浮き足加算率（%）2026-07-12: ""=自動(推奨%・無ければ50%)。編集時は記録のukiPct、旧記録(uki〇でukiPct無し)は"50"で従来値を保持。推奨/次点をタップ or 手入力で上書き可。
  var _useStateUKP = useState(initSig.ukiPct != null ? String(initSig.ukiPct) : (initSig.ukiUsed === true ? "50" : "")),
    _useStateUKPA = _slicedToArray(_useStateUKP, 2),
    fUkiPct = _useStateUKPA[0], setFUkiPct = _useStateUKPA[1];
  // RN加算α値（第5のα要素 2026-07-08h・RN＝ラウンドナンバー＝キリ番またぎ）: 〇×＋加算値（円・生値をそのまま加算・÷2等の計算なし）。全シグナルで表示。signal.rnUsed/rnValに保存。
  // 初期化: rnUsed===true→〇・それ以外（false/未設定/旧記録）→×。
  var _useStateRNU = useState(initSig.rnUsed === true ? "○" : "×"),
    _useStateRNUA = _slicedToArray(_useStateRNU, 2),
    fRnUsed = _useStateRNUA[0], setFRnUsed = _useStateRNUA[1];
  var _useStateRNV = useState(initSig.rnVal != null ? String(initSig.rnVal) : ""),
    _useStateRNVA = _slicedToArray(_useStateRNV, 2),
    fRnVal = _useStateRNVA[0], setFRnVal = _useStateRNVA[1];
  // RN加算自動判定（2026-07-20b）: 予定EP（水準線＋RN前α）の下二桁が中RN/大RNのバンド内なら自動で〇＋…50/…00までの加算額をセット・外れたら自動×。
  // rnAuto=false は「手動で上書き済み＝自動を止める」印。〇×か数値に触った瞬間falseになり、「↺自動」でtrueへ戻す。
  // 2026-07-29 ユーザー指示で既存記録も自動へ: 未設定（rnAuto無しの旧記録）＝自動＝新規と同じ扱い。明示的な false（手動で倒して保存した記録）だけ手動を維持。
  // 旧記録への rnAuto:true 付与は migrateData(_migRnAutoOn・app-01)が担当＝ここは「未設定なら自動」のフォールバック。旧仕様＝isEdit時は初期値false固定（過去記録を開いてもRNが書き換わらない）は撤回。
  var _useStateRNA = useState(initSig.rnAuto !== false),
    _useStateRNAA = _slicedToArray(_useStateRNA, 2),
    fRnAuto = _useStateRNAA[0], setFRnAuto = _useStateRNAA[1];
  // α値セクションのメモ（記録固有=signal.alphaMemo）2026-06-21。
  var _useStateALM = useState(initSig.alphaMemo || ""),
    _useStateALMA = _slicedToArray(_useStateALM, 2),
    fAlphaMemo = _useStateALMA[0], setFAlphaMemo = _useStateALMA[1];
  // α詳細データ表ポップアップ（閲覧のみ・記録帳「α値」タブと同じ表を流用）2026-07-13
  var _uAlTbl = useState(null), _alTblModal = _uAlTbl[0], _setAlTblModal = _uAlTbl[1];   // null | "base"（基本α詳細）| "special"（応用α詳細）
  var _uUkiTbl = useState(false), _ukiTblOpen = _uUkiTbl[0], _setUkiTblOpen = _uUkiTbl[1];   // 浮き足加算率の詳細データ表ポップアップ 2026-07-14d
  // 浮き足専用α化 2026-07-14g（第2弾-B）: 浮き足〇のとき基本α/応用αを使わず浮き足加算%のみ。浮き足基本/応用の2段（応用は根拠つき）＝基本α/応用αと同じ使い分け。
  var _uUkiSp = useState(initSig.ukiSpecial === true), fUkiSpecial = _uUkiSp[0], setFUkiSpecial = _uUkiSp[1];   // 浮き足応用フラグ（大きめ%・根拠つき）
  var _uUkiRsn = useState(Array.isArray(initSig.ukiReasons) ? initSig.ukiReasons.slice() : []), fUkiReasons = _uUkiRsn[0], setFUkiReasons = _uUkiRsn[1];   // 浮き足応用の根拠
  // α値見出しの右に出す「推奨基本α（直近25件/50件/100件/全期間）」の参考値。保存済み記録(この銘柄・v2・算入分・追加α〇は_elBaseAlphaPick内で除外＝×＋未選択の記録)から算出＝記録の参考用。
  // 窓はカレンダーでなく fDate を起点にした直近N件の件数窓＝銘柄別でカレンダー窓が痩せるのを避け「最近の傾向」を安定して映す 2026-06-21→件数ベース2026-06-26。全期間も含め母数は fDate(その日)の前日までの記録のみ＝当日(同日)を含めず、過去記録の編集時に未来・当日データを使わない(look-ahead回避)2026-06-22c。
  var _refBaseAlpha = useMemo(function() {
    if (!fStock) return null;
    var recs = _elStockRecsBefore(data, fStock, null);
    if (!recs.length) return null;
    var aiOf = function(r) { return _elAlphaInfo(r, data); };
    var pickOf = function(rs) { if (!rs || !rs.length) return null; var A = _elBaseAlphaA(rs, aiOf); if (!A) return null; var p = A.pick; if (!p || p.alpha == null || p.status === "none") return null; return { alpha: p.alpha, ok: p.status === "ok", alpha2: p.alpha2, add: A.add }; };   // 2026-06-27: 同じ窓から推奨追加α(add)も一緒に取得＝フォームの基本α/追加αの窓・起点を揃える
    // 件数ベースの窓【2026-06-26】: fDate前日までを日付順に並べ末尾から直近25/50/100件。キーw1/m1/m3は直近25/50/100件の意味。※2026-07-14: 推奨の選定は窓を使わず前日まで全期間(all)に統一＝w1/m1/m3は「直近期間別参考」の表示のみ（_defBaseAはallを使う・直近優先は廃止）。
    var _base = fDate ? recs.filter(function(r) { return r.date < fDate; }) : recs;
    var _sorted = _base.slice().sort(function(a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    var _lastN = function(n) { return _sorted.length > n ? _sorted.slice(_sorted.length - n) : _sorted.slice(); };
    var out = {
      w1: pickOf(_lastN(_EL_PERIOD_COUNTS[0])),
      m1: pickOf(_lastN(_EL_PERIOD_COUNTS[1])),
      m3: pickOf(_lastN(_EL_PERIOD_COUNTS[2])),
      all: pickOf(_base)
    };
    return out;
  }, [data, fStock, fDate]);
  // 詳細表ポップアップ用の母数（この銘柄・v2・算入・fDate前日まで＝推奨α値の算出と同一）とholiSet（頻度列用）2026-07-13
  var _alTblRecs = useMemo(function() {
    if (!fStock) return [];
    return _elStockRecsBefore(data, fStock, fDate);
  }, [data, fStock, fDate]);
  var _alTblHoli = useMemo(function() { return _buildHolidayDateSet(data && data.trades, data && data.custom && data.custom.eventCategories); }, [data]);
  // 推奨基本αの母数スコープ別pick（2026-07-14b ユーザー要望）: _alTblRecs（詳細表と同一母数＝この銘柄・前日まで全期間）をシグナルで絞り_elBaseAlphaPick。詳細表(_elBaseAlphaDetailV2)と同じ母数・同じ関数なので★が一致。scope="all"=銘柄全体。
  var _baTagsOf = function(s) { return (s && s.tags && s.tags.length) ? s.tags : (s && s.tag && s.tag !== "__custom__" ? [s.tag] : []); };
  var _baSignalList = useMemo(function() {
    var seen = {}, out = [];
    _alTblRecs.forEach(function(r) { _baTagsOf(r.signal).forEach(function(t) { if (t && !seen[t]) { seen[t] = 1; out.push(t); } }); });
    return out;
  }, [_alTblRecs]);
  var _baRecsForScope = function(scope) { return (!scope || scope === "all") ? _alTblRecs : _alTblRecs.filter(function(r) { return _baTagsOf(r.signal).indexOf(scope) >= 0; }); };
  var _baPickForScope = function(scope) {
    var rs = _baRecsForScope(scope);
    if (!rs.length) return { alpha: null, ok: false, n: 0, status: "none" };
    var p = _elBaseAlphaPick(rs, function(r) { return _elAlphaInfo(r, data); });
    return { alpha: (p && p.alpha != null && p.status !== "none") ? p.alpha : null, ok: !!(p && p.status === "ok"), n: rs.length, status: p ? p.status : "none" };   // status: ok/nomin(条件適合無し)/none(データ無し) 2026-07-14d
  };
  // 基本αの既定値＝直近50件の推奨基本α（無ければ100件→全期間でフォールバック）。直近25件は標本が薄くブレやすいので自動入力には使わず表示のみ（ユーザー方針 2026-06-22c→件数ベース2026-06-26）。自動入力は確信度の高い ok の推奨のみ使用（na=参考は使わない）。予想OS度とは連動しない 2026-06-21→2026-06-22再設計。
  var _baAlpha = function(w) { return (w && w.ok && w.alpha != null) ? w.alpha : null; };
  // 基本αに使う窓オブジェクトを確定（m1=直近50件→m3=100件→all=全期間）＝この同じ窓から推奨追加αも取る 2026-06-27。
  var _defBaseWin = _refBaseAlpha ? _refBaseAlpha.all : null;   // 2026-07-14: 直近50→100件優先を廃止＝銘柄全体は「前日まで全期間」pick。詳細表_elBaseAlphaDetailV2と同一の母数(_alTblRecs=_base)・同一関数(_elBaseAlphaA.pick)なので推奨★が完全一致（ユーザー指示）。
  var _defBaseA = _defBaseWin ? _baAlpha(_defBaseWin) : null;
  // 新規記録では基本αに直近50件の推奨基本αを自動入力（手動操作するまで・銘柄/日付変更で追従）2026-06-21→2026-06-22c→件数ベース2026-06-26。
  var _baTouchedRef = useRef(false);
  var _baAutoRef = useRef("");
  // 推奨基本αの母数スコープ（2026-07-14b ユーザー要望）: "all"=銘柄全体（既定）| シグナルtag。見出しの母数プルダウン／詳細表の「この推奨値を使う」で設定＝デフォルト全体。
  var _uBaScope = useState("all"), _baScope = _uBaScope[0], _setBaScope = _uBaScope[1];
  // 詳細表ポップアップ内で閲覧中の母数（フォームの_baScopeとは独立＝見るだけ・開くたび全体に戻す）。"all"|シグナルtag。
  var _uAlScope = useState("all"), _alTblScope = _uAlScope[0], _setAlTblScope = _uAlScope[1];
  // 詳細表ポップアップの母数種類（2026-07-23 ユーザー要望＝「表を参照」_ElDayAlphaPairと対称）: "band"=株価帯別（この銘柄の本日の帯と同じ帯だった全記録・銘柄横断）/"stock"=銘柄別（既存の全体/シグナルのサブトグル）。帯不明/材料日はstockへ自動フォールバック。開くたびbandへ戻す。
  var _uAlPool = useState("band"), _alTblPool = _uAlPool[0], _setAlTblPool = _uAlPool[1];
  // 詳細表ポップアップの期間 2026-08-12c（ユーザー要望「6/29以降のみに絞ったデータが見たい」）: false=前日まで全期間（既定）/ true=_EL_RULE_SINCE(2026-06-29)以降のみ。
  // ⚠️**既定を「6/29以降」にしてはいけない**。この表の★推奨は_elBaseAlphaA.pickで母数から計算し直すので、母数を絞ると
  //   フォームに自動入力される基本α（_defBaseA＝_refBaseAlpha.all＝前日まで全期間）と★が食い違う。
  //   「詳細表と同一母数・同一関数なので★が完全一致」(L6804のユーザー指示)を既定では守り、絞るのは閲覧操作のときだけにする。
  //   絞っている間は「★はこの母数で再計算＝自動入力のαとは一致しない」旨を赤字で出す。開くたびfalseへ戻す。
  var _uAlSince = useState(false), _alTblSince = _uAlSince[0], _setAlTblSince = _uAlSince[1];
  // （基本αの自動入力useEffectは_refSigAlpha定義の直後へ移動 2026-07-07c＝詳細別→シグナル別→銘柄全体の段階フォールバック値_autoBaseAを使うため。_defBaseAは銘柄全体段として温存）
  // 推奨追加α（追加α〇の記録だけを母数に「基本αから何円足すと損切り↓H1利益↑だったか」）2026-06-22→2026-06-27: 表示・自動入力している推奨基本αと同じ件数窓(_defBaseWin)から取る＝「合計」＝画面の基本α＋推奨追加α が一致（旧: 全期間窓固定で、表示する基本α(直近50件)と窓・起点が食い違っていた）。
  var _refAddAlpha = (_defBaseWin && _defBaseWin.add) ? _defBaseWin.add : null;
  // 推奨損切り値（実現H1損益をほぼ維持できる範囲で最小=タイトな損切り値・この銘柄の前日までの算入v2記録から。損切り回避率/H1勝率は根拠として併記）2026-06-22→22dタイト優先。
  var _refCutPick = useMemo(function() {
    return null;   // 2026-11-16 損切り撤去＝推奨損切りは出さない
    if (!fStock) return null;
    var recs = _elStockRecsBefore(data, fStock, fDate);
    if (!recs.length) return null;
    var p = _elCutPick(recs, function(r) { return _elAlphaInfo(r, data); });
    if (!(p && p.cut != null && p.status !== "none")) return null;
    return p;
  }, [data, fStock, fDate]);
  // シグナル/詳細別の推奨基本α・追加α（2026-07-06→2026-07-07c拡張・ユーザー選択＝自動入力もシグナル/詳細別）:
  // 選択中シグナル（先頭タグ）と①②③の選択詳細で母数を絞り、段階フォールバック＝詳細の組み合わせ→シグナル→銘柄全体（_defBaseA）の順で
  // 「データ十分（_elBaseAlphaPickのstatus ok・直近50→100→全期間の件数窓）」な推奨基本αを自動入力に使う（★表示）。データ不足の段は「データ不足(n=X)」表示で下の段へ。
  // 追加α・選択値ごとの内訳は表示のみ。母数はこの銘柄・v2・算入分・fDate前日まで（look-ahead回避）。日別ページ/シミュのrecoOfは銘柄全体のまま＝値がズレうる点はユーザー了承済み。
  var _refSigAlpha = useMemo(function() {
    if (!fStock || !fTags.length) return null;
    var _t = fTags[0];
    var _tagsOf = function(s) { return (s.tags && s.tags.length) ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : []); };
    var recs = _elCollectAllSignals(data).filter(function(r) {
      return r.stock === fStock && _epIsV2(r.signal) && _elInclData(r.signal) && (!fDate || r.date < fDate) && _tagsOf(r.signal).indexOf(_t) >= 0;   // 詳細タグ別分析＝分析母数（データ算入）2026-07-22f
    });
    var aiOf = function(r) { return _elAlphaInfo(r, data); };
    // 全期間pick（2026-07-14 直近50→100件窓を廃止）: 詳細別/シグナル別も「前日まで全期間」で推奨を出す＝銘柄全体(_defBaseA=_refBaseAlpha.all)と同じ全期間基準に統一（ユーザー指示・見出しと詳細表を一致）。返り値shapeは_elWinPickと同一{alpha,idealAlpha,ok,n,add}＝カスケード(.alpha/.ok)そのまま。okが無ければalpha=null・ok:false＝データ不足扱い。
    var _pickWin = function(rs) { if (!rs || !rs.length) return { alpha: null, idealAlpha: null, ok: false, n: 0, add: null }; var _A = _elBaseAlphaA(rs, aiOf); var p = _A ? _A.pick : null; if (!p || p.alpha == null || p.status === "none") return { alpha: null, idealAlpha: null, ok: false, n: rs.length, add: _A ? _A.add : null }; return { alpha: p.alpha, idealAlpha: p.idealAlpha, ok: p.status === "ok", n: rs.length, add: _A ? _A.add : null }; };
    // 選択値ごとの参考pick（全期間・表示のみ）＝そのセクションの値が一致する記録だけに絞る（旧フラット記録は③として一致判定）。
    var _pickOf = function(rs) { if (!rs.length) return { alpha: null, n: 0 }; var p = _elBaseAlphaPick(rs, aiOf); return (p && p.alpha != null && p.status !== "none") ? { alpha: p.alpha, ok: p.status === "ok", n: rs.length } : { alpha: null, n: rs.length }; };
    var _sel = (fSigDetail && fSigDetail[_t]) || null;
    var _selBs = _secUnion(_sel, "b"), _selKs = _secUnion(_sel, "k"), _selF = [];   // その他は廃止 2026-10-29k   // 参考pickは両分足の合併で 2026-10-29h
    var picks = [];
    _selBs.forEach(function(_bn) { picks.push({ sec: "b", lb: "底", name: _bn, pick: _pickOf(recs.filter(function(r) { return _elSigDetailSec(r.signal, _t).bs.indexOf(_bn) >= 0; })) }); });
    _selKs.forEach(function(_kn) { picks.push({ sec: "k", lb: "起", name: _kn, pick: _pickOf(recs.filter(function(r) { return _elSigDetailSec(r.signal, _t).ks.indexOf(_kn) >= 0; })) }); });
    _selF.forEach(function(_dn) { picks.push({ sec: "f", lb: "特", name: _dn, pick: _pickOf(recs.filter(function(r) { return _elSigDetailSec(r.signal, _t).f.indexOf(_dn) >= 0; })) }); });
    // 詳細の組み合わせ（選択した①②③をすべて満たす記録）＝最も具体的な母数。①②③とも未選択ならnull。
    var det = (_selBs.length || _selKs.length || _selF.length) ? _pickWin(recs.filter(function(r) {
      var _sc = _elSigDetailSec(r.signal, _t);
      for (var j = 0; j < _selBs.length; j++) { if (_sc.bs.indexOf(_selBs[j]) < 0) return false; }
      for (var j2 = 0; j2 < _selKs.length; j2++) { if (_sc.ks.indexOf(_selKs[j2]) < 0) return false; }
      for (var i = 0; i < _selF.length; i++) { if (_sc.f.indexOf(_selF[i]) < 0) return false; }
      return true;
    })) : null;
    return { tag: _t, sig: _pickWin(recs), det: det, picks: picks };
  }, [data, fStock, fDate, fTags, fSigDetail]);
  // 推奨基本α＝現在の母数スコープ(_baScope・既定=全体)のpick＝auto-input/見出し/_fBaseAInputの正本（2026-07-14b：旧カスケードdet→sig→stkの自動優先は廃止＝デフォルト全体・切替はユーザー操作）。詳細表と同一母数(_alTblRecs)・同一関数(_elBaseAlphaPick)。
  var _baActive = useMemo(function() { return _baPickForScope(_baScope); }, [_alTblRecs, _baScope, data]);
  var _autoBaseA = _baActive.alpha;
  // 本日の採用α値（EPナビと共有・charts.epNaviDayAlpha）を新規記録の基本α既定に採用（あれば固定＝シグナル変更でも追従しない）2026-07-21。2026-07-23: 未設定時の推奨基本α_autoBaseAフォールバックは廃止＝その日の採用α値のみをデフォルトに（無ければ入力欄は空「ー」・推奨基本αは右に参考表示）。見出しの推奨基本α表示は_autoBaseAのまま＝履歴推奨。
  var _dayBaseA = _epnDayAlphaGet(data, fStock, fDate);
  var _baDefault = _dayBaseA;   // その日の採用α値のみ（推奨基本αフォールバック廃止 2026-07-23）
  // 母数スコープ変更＝そのスコープのpickを基本α欄へ即反映（手touched解除＝以後もこのスコープpickを追従）。見出しプルダウン／詳細表「この推奨値を使う」／「全体の推奨値にする」から呼ぶ。
  var _applyBaScope = function(scope) {
    _setBaScope(scope);
    _baTouchedRef.current = (_dayBaseA != null);   // dayAlpha固定時のみ手動上書き扱い＝自動useEffectの巻き戻しを止めスコープ切替を効かせる（dayAlpha無しは従来どおり追従）2026-07-21
    var pv = _baPickForScope(scope).alpha;
    _baAutoRef.current = (pv != null) ? String(pv) : "";
    setFBaseAlpha(pv != null ? String(pv) : "");   // pv=null（この母数に基本α推奨なし）は欄も空に＝見出し「—」と一致・旧スコープの値を残さない（2026-07-14b レビュー反映）
  };
  // 新規記録では基本αに段階フォールバックの推奨基本αを自動入力（手動操作するまで・銘柄/日付/シグナル/詳細変更で追従）2026-06-21→2026-07-07c。
  useEffect(function() {
    if (isEdit || _baTouchedRef.current) return;
    if (_baDefault == null) return;
    if (fBaseAlpha !== "" && fBaseAlpha !== _baAutoRef.current) return;
    var _nv = String(_baDefault);
    _baAutoRef.current = _nv;
    if (_nv !== fBaseAlpha) setFBaseAlpha(_nv);
  }, [_baDefault, fBaseAlpha, isEdit]);
  // 母数スコープは銘柄ごと（2026-07-14b）: 銘柄が変わったら母数を全体に戻す（別銘柄に存在しないシグナルへの持ち越し防止・デフォルト全体）。
  useEffect(function() { _setBaScope("all"); _setAlTblScope("all"); }, [fStock]);
  // ライン併存ルール（独自欄fLineCoexist 2026-07-08g）: 〇にすると基本α欄へ1を自動入力＝切替の瞬間だけ効き、手修正可・×へ戻すと1なら空へ戻し推奨に復帰。新規/編集どちらも適用（EPナビ_EpnCalcFormと同ルール＝二重実装・変更時は両方直す）。旧・併存ラインチップ検知はmigrateData _migLineCoexistで本フラグへ移行済み。
  var _kyozPrevRef = useRef(fLineCoexist);
  useEffect(function() {
    if (fLineCoexist === _kyozPrevRef.current) return;
    _kyozPrevRef.current = fLineCoexist;
    if (fLineCoexist) setFBaseAlpha("1");
    else { _baTouchedRef.current = false; setFBaseAlpha(function(_p) { return _p === "1" ? "" : _p; }); }
  }, [fLineCoexist]);
  // 推奨追加αの表示も同じ段階（詳細別→シグナル別→銘柄全体）で最初に得られたものを使う（表示のみ・追加α欄への自動入力はしない）。
  var _refAddAlphaSrc = (_refSigAlpha && _refSigAlpha.det && _refSigAlpha.det.add) ? { add: _refSigAlpha.det.add, src: "詳細別" }
    : ((_refSigAlpha && _refSigAlpha.sig && _refSigAlpha.sig.add) ? { add: _refSigAlpha.sig.add, src: "シグナル別" }
    : (_refAddAlpha ? { add: _refAddAlpha, src: "銘柄全体" } : null));
  // 推奨応用α（応用α採用時の自動入力）: この銘柄の応用〇記録（浮き足〇/RN〇除外・fDate前日まで）から独立α最適(_elSpecialAlphaPick)。応用shape or null。
  // 母数スコープ _spScope（既定=all=銘柄全体＝移行のspecialAlphaと一致／シグナル名でその記録のシグナルに絞る）＝基本αの_baScope/_baPickForScopeと対称 2026-07-14f。
  var _uSpScope = useState("all"), _spScope = _uSpScope[0], _setSpScope = _uSpScope[1];
  var _spRecsForScope = function(scope) {
    if (!fStock) return null;
    var aiOf = function(r) { return _elAlphaInfo(r, data); };
    var allR = _elStockRecsBefore(data, fStock, fDate);
    var _bp = allR.length ? _elBaseAlphaPick(allR, aiOf) : null;   // 銘柄全体の基本α理想＝応用αを基本αより大きくクランプ 2026-07-13
    var recs = allR.filter(_elIsSpecialAlphaPoolRec);
    if (scope && scope !== "all") recs = recs.filter(function(r) { return _baTagsOf(r.signal).indexOf(scope) >= 0; });   // シグナル別スコープ（基本α_baRecsForScopeと同一のタグ判定）
    if (!recs.length) return null;
    var p = _elSpecialAlphaPick(recs, aiOf, _bp ? _bp.idealAlpha : null);
    return (p && p.status !== "none") ? p : null;   // nominも保持（alpha=nullで潰さない）＝フォームに「ー（条件適合無し）」を出す 2026-07-14f
  };
  var _refSpecial = useMemo(function() { return _spRecsForScope(_spScope); }, [data, fStock, fDate, _spScope]);
  var _refSpecialA = (_refSpecial && _refSpecial.alpha != null) ? _refSpecial.alpha : null;
  // 本日の採用応用α値（charts.epNaviDaySpecialAlpha）を応用α既定に採用（種別=応用α選択時に充填）2026-07-21。2026-07-23: 未設定時の推奨応用α_refSpecialAフォールバックは廃止＝その日の採用応用α値のみ（無ければ入力欄は空「ー」・推奨応用αは右に参考表示）。基本αの_baDefaultと対称。
  var _daySpecialA = _epnDaySpecialAlphaGet(data, fStock, fDate);
  var _spDefault = _daySpecialA;   // その日の採用応用α値のみ（推奨応用αフォールバック廃止 2026-07-23）
  // スコープ切替＝そのスコープの推奨応用αを応用α欄へ即反映（基本αの_applyBaScopeと対称）。null（推奨なし）は欄を空に＝見出し「—」と一致。
  var _applySpScope = function(scope) { _setSpScope(scope); var pv = _spRecsForScope(scope); var pa = (pv && pv.alpha != null) ? pv.alpha : null; setFSpecialAlpha(pa != null ? String(pa) : ""); };
  // 合計算入／データ算入（2軸 2026-07-22f）: 記録固有 signal.includeInTotal / includeInData。既定は算入(ON)。旧記録の未設定はincludeInTotalに追従。
  // 「本日の取引銘柄」に選ばれていない候補銘柄（rotatingStocksに属しdailyStock[日]でない＝データのみ）の新規記録は、既定で【合計算入OFF・データ算入ON】＝合計から外れ分析に残る（ユーザー要望 2026-07-22f・見た目でも除外が分かるようチェックを外す）。明示設定(includeInTotal/InData)があればそれを優先。
  var _indDataOnlyCand = (function() {
    if (!fStock || !_dsPoolHas(data, fDate, fStock)) return false;   // 3銘柄の日(2026-11-11〜)は全銘柄が候補
    return !(_dsTrioMode(fDate) ? _dsInTotal(data, fDate, fStock) : _dailyStockHas(data, fDate, fStock));   // ＋スポット 2026-11-25   // 候補で「その日の指定銘柄（複数可 2026-08-06）でない」→データのみ（合計算入OFF既定）。未指定日は候補すべてOFF既定（2026-07-23 ユーザー選択B＝_isDataOnlyと対称に未指定日カーブアウトを撤回）。指定銘柄のみON既定
  })();
  // ※見送り理由の必須判定 _skipMemoReq は EP位置(_fEpIdxLive)も見るので、その導出の直後に置いてある（下方を検索）。
  var _useStateINC = useState((initSig.includeInTotal != null && initSig.provisional !== true) ? (initSig.includeInTotal !== false) : (_indDataOnlyCand ? false : true)),   // 仮の記録の不算入は仮のせい＝本を足したら算入に戻す 2026-11-09
    _useStateINCA = _slicedToArray(_useStateINC, 2),
    fIncl = _useStateINCA[0], setFIncl = _useStateINCA[1];
  var _useStateIND = useState(initSig.includeInData != null ? (initSig.includeInData !== false) : (_indDataOnlyCand ? true : (initSig.includeInTotal !== false))),
    _useStateINDA = _slicedToArray(_useStateIND, 2),
    fInclData = _useStateINDA[0], setFInclData = _useStateINDA[1];

  var _useStateEONO = useState(initSig.entryOsNo != null ? Number(initSig.entryOsNo) : null),
    _useStateEONOA = _slicedToArray(_useStateEONO, 2),
    fEntryOsNo = _useStateEONOA[0], setFEntryOsNo = _useStateEONOA[1];  // 実エントリーしたOS（2026-08-05に1〜3→1〜5へ拡張・OS4=H1/OS5=H2）
  // 2026-08-05 撤退（手じまい）したOS。1〜5。入より前は選べない。保存は signal.exitOsNo。
  // 保有時間や「うち損切り」は当面これまでどおり計算上の手じまい位置から出す（実データへの切替は別途）。
  var _useStateXONO = useState(initSig.exitOsNo != null ? Number(initSig.exitOsNo) : null),
    _useStateXONOA = _slicedToArray(_useStateXONO, 2),
    fExitOsNo = _useStateXONOA[0], setFExitOsNo = _useStateXONOA[1];
  var _useStateEOSS = useState(initSig.entryOsSign || null),
    _useStateEOSSA = _slicedToArray(_useStateEOSS, 2),
    fEntryOsSign = _useStateEOSSA[0], setFEntryOsSign = _useStateEOSSA[1];
  var _useStateEOSV = useState(initSig.entryOsVal != null ? String(initSig.entryOsVal) : ""),
    _useStateEOSVA = _slicedToArray(_useStateEOSV, 2),
    fEntryOsVal = _useStateEOSVA[0], setFEntryOsVal = _useStateEOSVA[1];
  var _useStateXOSS = useState(initSig.exitOsSign || null),
    _useStateXOSSA = _slicedToArray(_useStateXOSS, 2),
    fExitOsSign = _useStateXOSSA[0], setFExitOsSign = _useStateXOSSA[1];
  var _useStateXOSV = useState(initSig.exitOsVal != null ? String(initSig.exitOsVal) : ""),
    _useStateXOSVA = _slicedToArray(_useStateXOSV, 2),
    fExitOsVal = _useStateXOSVA[0], setFExitOsVal = _useStateXOSVA[1];



  var _oscSignedRef = useRef(0);
  var _ewSignedRef = useRef(0);
  var _hhSignedRef = useRef(0);
  var _hwSignedRef = useRef(0);
  var _h2hSignedRef = useRef(0);
  var _h2wSignedRef = useRef(0);
  var _entryOsSignedRef = useRef(0);
  var _exitOsSignedRef = useRef(0);
  var _os2hSignedRef = useRef(0);
  var _os2cSignedRef = useRef(0);
  var _os3hSignedRef = useRef(0);
  var _os3cSignedRef = useRef(0);
  var _signedFromState = function(valStr, mul) { return (valStr === "" || valStr == null) ? null : mul * Math.abs(Number(valStr) || 0); };
  _oscSignedRef.current = _signedFromState(fOsConfVal,  fOsConfSign === "+" ? 1 : fOsConfSign === "-" ? -1 : 0);
  _os2hSignedRef.current = _signedFromState(fOs2High, fOs2HighSign === "+" ? 1 : fOs2HighSign === "-" ? -1 : 0);
  _os2cSignedRef.current = _signedFromState(fOs2Conf, fOs2ConfSign === "+" ? 1 : fOs2ConfSign === "-" ? -1 : 0);
  _os3hSignedRef.current = _signedFromState(fOs3High, fOs3HighSign === "+" ? 1 : fOs3HighSign === "-" ? -1 : 0);
  _os3cSignedRef.current = _signedFromState(fOs3Conf, fOs3ConfSign === "+" ? 1 : fOs3ConfSign === "-" ? -1 : 0);
  _ewSignedRef.current  = _signedFromState(fEstWidthVal,  fEstWidthSign === "-" ? 1 : fEstWidthSign === "+" ? -1 : 0);
  _hhSignedRef.current  = _signedFromState(fHoldHighVal,  fHoldHighSign === "-" ? 1 : fHoldHighSign === "+" ? -1 : 0);
  _hwSignedRef.current  = _signedFromState(fHoldWidthVal, fHoldWidthSign === "-" ? 1 : fHoldWidthSign === "+" ? -1 : 0);
  _h2hSignedRef.current = _signedFromState(fHold2HighVal,  fHold2HighSign === "-" ? 1 : fHold2HighSign === "+" ? -1 : 0);
  _h2wSignedRef.current = _signedFromState(fHold2WidthVal, fHold2WidthSign === "-" ? 1 : fHold2WidthSign === "+" ? -1 : 0);
  _entryOsSignedRef.current = _signedFromState(fEntryOsVal, fEntryOsSign === "+" ? 1 : fEntryOsSign === "-" ? -1 : 0);
  _exitOsSignedRef.current  = _signedFromState(fExitOsVal,  fExitOsSign === "+" ? 1 : fExitOsSign === "-" ? -1 : 0);

  var _applySigned = function(ref, delta, upSign, downSign, setVal, setSign, after) {

    if (ref.current == null) { ref.current = 0; setVal("0"); setSign(null); if (after) after(0); return; }
    var s = ref.current + delta;
    ref.current = s;
    if (s > 0) { setVal(String(s)); setSign(upSign); }
    else if (s < 0) { setVal(String(-s)); setSign(downSign); }
    else { setVal("0"); setSign(null); }
    if (after) after(s);
  };

  var _hwAfter = function(s) {
    var _av2 = _fAlpha;
    if (_av2 == null) return;
    setFHoldOsConf(_av2 - (-s));
  };
  var _h2wAfter = function(s) {
    var _av2 = _fAlpha;
    if (_av2 == null) return;
    setFHold2OsConf(_av2 - (-s));
  };
  // OS1〜OS5 をCAの1分足から自動入力（2026-11-07）。OS1＝記録の時刻の1分足・以降1分ずつ。高値＝高値−水準線・確定値＝終値−水準線（円・整数）。
  //   水準線・時刻を変えたら打ち終わり（1.2秒）に全部入れ直す（過去記録は開いただけでは書き換えない）＋「📥 チャートからOSを入れる」でも全部入れ直し。OS1の高値が水準線より下なら入れずに知らせる。
  var _useStateOSA = useState(""), fOsAutoMsg = _useStateOSA[0], setFOsAutoMsg = _useStateOSA[1];
  var _osAutoCalc = function() {
    if (!caLine || caLine.st !== "ok") return { ok: false, why: "CAのチャートなし" };
    var lv = Number(fLevelPrice); if (fLevelPrice === "" || fLevelPrice == null || isNaN(lv)) return { ok: false, why: "基準ラインが未入力" };
    var b1 = caLine.b1 || [], i0 = _snlIdxAt(b1, fTime, "1"); if (i0 < 0) return { ok: false, why: "記録の時刻の足がCAにありません" };
    if (Math.abs(lv - b1[i0].c) > Math.abs(b1[i0].c) * 0.1) return { ok: false, why: "基準ライン（" + fLevelPrice + "）が株価とかけ離れています" };   // 入力途中の水準線で入れてしまわない
    var legs = []; for (var k = 0; k < 5; k++) { var b = b1[i0 + k]; legs.push(b ? { h: Math.round(b.h - lv), c: Math.round(b.c - lv) } : null); }
    return { ok: true, legs: legs };
  };
  var _osApplyAuto = function(onlyEmpty, auto) {
    var r = _osAutoCalc(); if (!r.ok) { setFOsAutoMsg(auto ? "" : "OSを入れられません：" + r.why); return; }
    var msg = [], L = r.legs;
    var put = function(cur, v, setVal, setSign, up, dn, after) {   // up/dn＝その欄の↑/↓の符号（OS1〜3:"+"/"-"・OS4/5:"-"/"+"）
      if (v == null || (onlyEmpty && cur !== "" && cur != null)) return;
      setVal(String(Math.abs(v))); setSign(v > 0 ? up : v < 0 ? dn : null); if (after) after(v);
    };
    if (L[0]) {
      if (!(onlyEmpty && fOsVal !== "" && fOsVal != null)) { if (L[0].h < 0) { msg.push("OS1の高値が基準ラインより下（" + L[0].h + "円）のため入れていません"); if (!onlyEmpty) setFOsVal(""); } else setFOsVal(String(L[0].h)); }
      put(fOsConfVal, L[0].c, setFOsConfVal, setFOsConfSign, "+", "-");
    }
    if (L[1]) { put(fOs2High, L[1].h, setFOs2High, setFOs2HighSign, "+", "-"); put(fOs2Conf, L[1].c, setFOs2Conf, setFOs2ConfSign, "+", "-"); }
    if (L[2]) { put(fOs3High, L[2].h, setFOs3High, setFOs3HighSign, "+", "-"); put(fOs3Conf, L[2].c, setFOs3Conf, setFOs3ConfSign, "+", "-"); }
    if (L[3]) { put(fHoldHighVal, L[3].h, setFHoldHighVal, setFHoldHighSign, "-", "+"); put(fHoldWidthVal, L[3].c, setFHoldWidthVal, setFHoldWidthSign, "-", "+", _hwAfter); }
    if (L[4]) { put(fHold2HighVal, L[4].h, setFHold2HighVal, setFHold2HighSign, "-", "+"); put(fHold2WidthVal, L[4].c, setFHold2WidthVal, setFHold2WidthSign, "-", "+", _h2wAfter); }
    var nMiss = L.filter(function(x) { return !x; }).length;
    if (nMiss) msg.push("CAに足が無いOS（" + nMiss + "本）は入れていません");
    setFOsAutoMsg(msg.length ? msg.join("／") : (auto ? "✓ 自動で入れました" : "✓ チャートからOSを入れました"));
  };
  // 2026-11-25 確定浮き足残り：基準ライン＝OS1（記録の時刻の1分足）の終値・VAP値0。新規は自動（時刻・シグナルを変えたら合わせ直す）・既存はボタンだけ。
  var _csClose = function() {
    if (!caLine || caLine.st !== "ok" || !fTime) return null;
    var b1 = caLine.b1 || [], i0 = _snlIdxAt(b1, fTime, "1");
    return (i0 >= 0 && b1[i0] && b1[i0].c != null) ? Number(b1[i0].c) : null;
  };
  var _csGap = function() { var c = _csClose(); if (c == null) return null; return (String(fLevelPrice) === String(c) && (!_vapMode || String(fVap) === "0")) ? null : c; };   // 合っていなければ終値・合っていれば null
  var _csApply = function() { var c = _csClose(); if (c == null) return; setFCsOn(true); setFLevelPrice(String(c)); if (_vapMode) setFVap("0"); };
  var _csInitKey = useRef(fTime + "|" + _fCloseSigT);
  useEffect(function() {
    if (!_fCloseSig || !caLine || caLine.st !== "ok") return;
    if (isEdit && (fTime + "|" + _fCloseSigT) === _csInitKey.current) return;   // 既存の記録は開いただけでは変えない
    if (_csGap() != null) _csApply();
  }, [caLine, fTime, _fCloseSig]);
  var _osAutoInitKey = useRef(fTime + "|" + fLevelPrice);
  useEffect(function() {
    if (!caLine || caLine.st !== "ok") return;
    if (isEdit && (fTime + "|" + fLevelPrice) === _osAutoInitKey.current) return;   // 過去記録は開いただけでは書き換えない
    var _tm = setTimeout(function() { if (_fCloseSig && _csGap() != null) return; _osApplyAuto(false, true); }, 1200);   // 確定浮き足残りは基準ラインを合わせた後に入れる   // 水準線・時刻を変えたら全部入れ直す（ボタンと同じ）2026-11-07 ユーザー決定   // 打ち終わるのを待つ（1文字ごとに入れると途中の水準線で空欄が埋まってしまう）
    return function() { clearTimeout(_tm); };
  }, [caLine, fTime, fLevelPrice]);



  
  // 採用α値 = base-levelα（採用α選択が応用なら応用α値、通常なら基本α値）＋ 浮き足加算α値 ＋ RN加算。これが採用α＝全計算で使用（2026-07-13 応用α化）。
  var _fBaseAInput = (fBaseAlpha !== "" && !isNaN(Number(fBaseAlpha))) ? Number(fBaseAlpha) : ((!isEdit && _baDefault != null) ? _baDefault : 0);   // 基本α入力（新規＝その日の採用α値のみ・無ければ0＝推奨基本αフォールバック廃止で予定EPもその日の採用α値ベース 2026-07-23）
  var _fSpecialA = (fSpecialAlpha !== "" && !isNaN(Number(fSpecialAlpha))) ? Number(fSpecialAlpha) : ((!isEdit && _spDefault != null) ? _spDefault : _fBaseAInput);   // 応用α入力（新規＝その日の採用応用α値のみ・無ければ基本α入力＝推奨応用αフォールバック廃止 2026-07-23）
  var _fBaseLevel = (fAlphaKind === "special") ? _fSpecialA : _fBaseAInput;   // base-levelα正本（採用α選択で切替）
  // 浮き足加算α値（2026-07-03→2026-07-07で対象を複数化）: 全シグナルで欄を表示・算入可（2026-07-07 旧＝底抜け系のみ_elUkiSignalNames→拡大）。〇のとき入力値(前足浮き値)×採用加算率（推奨%・既定50%・07-12d）を切捨て加算。
  // 2026-08-17c 引退（_UKI_INPUT_RETIRED）。**編集中の記録が既に浮き足〇なら出す**＝編集開始時の initSig で判定する。
  //   ⚠️ライブの fUkiUsed で判定してはいけない＝編集中に×へ倒した瞬間に欄が消えて〇へ戻せなくなる。
  //   旧: `true` 決め打ち（2026-07-07 に底抜け系限定の_elUkiSignalNamesゲートを解除した名残）。
  var _showUki = _elUkiInputVisible(_elUkiYes(initSig));
  // 浮き足加算率: 記録日前日までの全銘柄浮き足〇記録から推奨(reco)/次点(runnerUp)を算出（_elUkiPctSweep）。fUkiPct=""は自動=推奨(無ければ50%)。加算=floor(浮き値×採用%/100)。2026-07-12
  var _ukiReco = useMemo(function() { return _elUkiPctPickScoped(data, fDate, fUkiSpecial ? "special" : "basic", fUkiSpecial ? fUkiReasons : null, fStock); }, [data, fDate, fUkiSpecial, fUkiReasons, fStock]);   // 2026-07-14g 浮き足基本/応用のタグ別プール推奨（応用は選択根拠で絞る・薄ければ全応用）。2026-07-25 fStockを渡して株価帯優先（帯が薄ければ全銘柄へフォールバック）
  var _effUkiPct = _elUkiEffPct(fUkiPct, _ukiReco.reco);   // 2026-07-14 共通化
  var _vapMode = _vapWorld(fDate);   // 8/20以降＝α値でなくVAP値で入力（浮き足・RN・基本/応用は無し）2026-10-04
  // 補正の例外（①底抜け大RN×VAP0円＝マイナス補正なし・2026-10-21から全シグナル）2026-10-20: 条件がそろったら補正を0に、外れたら元に戻す（手で変えるのは可）
  var _fVapEx = _vapMode && _vapAdjExemptLv(fLevelPrice, fVap);   // 2026-10-26 水準線値が大RN（100円単位）×VAP0円
  useEffect(function() {
    if (_fVapEx && fVapAdj < 0) { _vapExAutoRef.current = fVapAdj; setFVapAdj(0); }
    else if (!_fVapEx && _vapExAutoRef.current != null) { if (fVapAdj === 0) setFVapAdj(_vapExAutoRef.current); _vapExAutoRef.current = null; }
  }, [_fVapEx]);
  var _fRnLv = (fLevelPrice !== "" && !isNaN(Number(fLevelPrice))) ? Number(fLevelPrice) : null;
  var _fRnTier = (_vapMode && _fRnLv != null && fVap !== "" && !isNaN(Number(fVap))) ? _rnTierOfPrice(_fRnLv + Number(fVap) + (fVapAdj || 0)) : null;   // RN補正の区分＝RN補正を足す前のEP
  var _fCsNoAdj = _fCloseSig && _vapMode;   // 確定浮き足残り＝VAP補正・RN補正なし 2026-11-25
  var _fRnAdjEff = _fCsNoAdj ? 0 : (fRnAdj != null) ? fRnAdj : (_fRnTier ? _rnAdjSetting(data, _fRnTier) : 0);
  var _fVapA = (fVap !== "" && !isNaN(Number(fVap))) ? Number(fVap) + (_fCsNoAdj ? 0 : (fVapAdj || 0)) + _fRnAdjEff : ((isEdit && initSig.alphaVal != null && !isNaN(Number(initSig.alphaVal))) ? Number(initSig.alphaVal) : 0);   // 未入力は0（編集で旧α記録を開いた場合は旧αを据え置き＝vapVal未設定のまま）
  var _fUkiAdd = _vapMode ? 0 : _elUkiAddVal(_showUki && fUkiUsed === "○", fUkiVal, _effUkiPct);   // 2026-07-14 共通化
  // RN加算は「〇」のとき入力値をそのまま加算（第5要素 2026-07-08h・÷2等の計算なし）。×なら0。
  var _fRnAdd = _vapMode ? 0 : _elRnAddVal(fRnUsed === "○", fRnVal);   // 2026-07-14 共通化
  var _fAlpha = _vapMode ? _fVapA : ((fUkiUsed === "○" ? 0 : _fBaseLevel) + _fUkiAdd + _fRnAdd);   // 2026-07-14g 浮き足〇＝土台α不使用＝採用α＝浮き足加算＋RN のみ（基本α/応用αは通常時のみ）
  // RN加算自動判定 2026-07-20b（_fBaseLevel/_fUkiAdd の定義後でないと undefined を掴むのでこの位置）。
  // RN前α＝基底α＋浮き足加算（RNは含めない＝予定EPにRNが入ると判定が循環するため）。null＝水準線未入力で判定不可＝現状維持＋ヒント表示。
  var _fRnPre = (fUkiUsed === "○" ? 0 : _fBaseLevel) + _fUkiAdd;
  var _fRnAutoAdd = _elRnAutoFrom(fLevelPrice, _fRnPre);   // null=判定不可 / 0=対象外(自動×) / >0=加算額
  // RN種別 2026-09-02: RN加算“前”EPの下二桁から中RN(…50)／大RN(…00＝100・1000台)を都度導出（保存はしない）。null＝水準線未入力・ちょうどキリ番で判定不可。
  var _fRnPreEp = (fLevelPrice !== "" && fLevelPrice != null && !isNaN(Number(fLevelPrice)) && !isNaN(_fRnPre)) ? (Number(fLevelPrice) + _fRnPre) : null;
  var _fRnKind = _elRnTierAt(_fRnPreEp), _fRnKindI = _elRnKindInfo(_fRnKind);
  // 水準線値の入力ボックス（2026-07-20b）: 「分足」欄の右と「OS」見出しの右の2箇所に置く共通部品。
  // 同じ state(fLevelPrice/setFLevelPrice) を見るので、どちらで打っても相互に自動反映される（同期処理は不要）。
  // 見た目・挙動を1箇所に集約＝2つが食い違わない（同一UIの二重実装はreplace_all事故の元・[[reference_scalping_edit_gotchas]]）。
  var _lvPriceBox = function(_k, _label) {
    return React.createElement("div", { key: _k,
      style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 7px", borderRadius: 6, background: "#F1F5F9", border: "1px solid #CBD5E1", fontSize: 11, fontWeight: 400, textTransform: "none", letterSpacing: 0 } },
      React.createElement("span", { style: { color: "#64748B", fontWeight: 700 } }, _label || "基準ライン"),
      React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #CBD5E1", borderRadius: 4, overflow: "hidden" } },
        React.createElement("input", {
          type: "text", inputMode: "decimal", step: "1", min: "0",
          value: fLevelPrice,
          onChange: function(e) { setFLevelPrice(_toHankakuDecimal(e.target.value)); },
          placeholder: "—",
          style: { padding: "2px 5px", fontSize: 12, fontWeight: 700, color: "#334155", border: "none", outline: "none", background: "#fff", width: 70, textAlign: "right", boxSizing: "border-box" }
        }),
        _stepBtn(
          function() { setFLevelPrice(function(v) { return String((parseFloat(v) || 0) + 1); }); },
          function() { setFLevelPrice(function(v) { return String(Math.max(0, (parseFloat(v) || 0) - 1)); }); }
        )
      ),
      React.createElement("span", { style: { fontSize: 11, color: "#94A3B8" } }, "円")
    );
  };
  // 底抜け前足−底抜けライン（水準線）＝浮き値を自動計算しfUkiValへ（下流無改修）。前足orライン未入力なら据え置き＝過去記録は保存済みukiValを維持。2026-07-21
  useEffect(function() {
    if (fUkiUsed !== "○") return;
    if (fUkiPrev === "" || isNaN(Number(fUkiPrev))) return;
    if (fLevelPrice === "" || isNaN(Number(fLevelPrice))) return;
    var _d = Math.max(0, Number(fUkiPrev) - Number(fLevelPrice));
    var _s = String(_d);
    if (fUkiVal !== _s) setFUkiVal(_s);
  }, [fUkiPrev, fLevelPrice, fUkiUsed]);
  useEffect(function() {
    if (!fRnAuto || _fRnAutoAdd == null) return;
    var _w = _fRnAutoAdd > 0 ? "○" : "×";
    if (fRnUsed !== _w) setFRnUsed(_w);
    var _wv = _fRnAutoAdd > 0 ? String(_fRnAutoAdd) : "";
    if (fRnVal !== _wv) setFRnVal(_wv);
  }, [fRnAuto, _fRnAutoAdd, fRnUsed, fRnVal]);
  var _fCutLine = (function() {
    var _ck = fStock + "_" + fDate;
    var _cd = data.charts && data.charts[_ck];
    return Infinity;   // 2026-11-16 損切り撤去（記録フォームのライン判定を無効化）
  })();
  // === EP起算方式: フォーム状態からEP位置・E判定をライブ導出（OS1高値=常に↑正・OS2/3は符号付き）===
  // 確定待ち（旧5分足確定足 2026-10-17→2026-10-19）: チェック欄の値。手動のみ（新規の初期値はオフ）。
  //   保存するか（＝導入後の記録として扱うか）: 新規は常に／既存はもともと値を持つか、ここで付けたときだけ（旧記録は触らなければ一切変わらない）。
  var _useStateCE = useState(isEdit ? initSig.ceOn === true : false),
    fCeOn = _useStateCE[0], setFCeOn = _useStateCE[1];
  var _fCeActive = !isEdit || typeof initSig.ceOn === "boolean" || fCeOn;
  var _useStateKD = useState(_kakudoOf(initSig)), fKakudo = _useStateKD[0], setFKakudo = _useStateKD[1];   // エントリー確度 A/B/C 2026-11-20（新規は未選択＝保存時に必須）
  var _useStateBR = useState(initSig.bRatio != null ? _bRatioOf(initSig) : _bRatioDef(data, initSig.kakudo)), fBRatio = _useStateBR[0], setFBRatio = _useStateBR[1];   // Bの①の割合%（初期値＝設定 custom.bRatioDef）
  var _pickKakudo = function(k) {
    var _was = fKakudo === "B" || fKakudo === "C" || fKakudo === "D" || fKakudo === "F";
    setFKakudo(k); setFCeOn(k !== "A" && k !== "E");   // E（旧D）もAと同じく確定待ちしない 2026-11-20z／2026-11-22 D＝Cの分割は確定待ちオン
    if (_kdSplit(k) && k !== fKakudo) setFBRatio((initSig.kakudo === k && initSig.bRatio != null) ? _bRatioOf(initSig) : _bRatioDef(data, k));   // 割合の初期値はB・Dで別（2026-11-22）
    if (k === "F" && fKakudo !== "F") setFDShares((initSig.kakudo === "F" && initSig.dShares != null) ? _dSharesOf(initSig) : _fShDef(data));   // 2026-12-07 F の株数＝EP①の株数（初期値はFの割合の初期値から）
    if (k === "E" && fKakudo === "F") setFDShares((initSig.kakudo === "E" && initSig.dShares != null) ? _dSharesOf(initSig) : _dSharesDef(data));
    if ((k === "B" || k === "C" || k === "D" || k === "F") && !_was) setFCeTopOn(true);   // 2026-11-20z5 B・Cに切り替えたら直上VAPは初期オン（既存記録を開いてBにしたときもオフにならない・ユーザー指摘）
  };
  var _useStateDS = useState(initSig.dShares != null ? _dSharesOf(initSig) : _dSharesDef(data)), fDShares = _useStateDS[0], setFDShares = _useStateDS[1];   // Dの株数（初期値＝設定 custom.dSharesDef）2026-11-20z
  var _fBR = fKakudo === "F" ? _fRatioOfSh(_dSharesClamp(fDShares)) : fBRatio;   // 2026-12-07 F の割合＝EP①の株数÷1000（合計はAと同じ1000株）
  var _useStateCER = useState(Array.isArray(initSig.ceReasons) ? initSig.ceReasons.slice() : []),   // 確定待ちの理由（選択肢）2026-10-19
    fCeReasons = _useStateCER[0], setFCeReasons = _useStateCER[1];
  var _useStateCRT = useState((function() { var m = (initSig.ceReasonTf && typeof initSig.ceReasonTf === "object") ? Object.assign({}, initSig.ceReasonTf) : {}; if (!initSig.ceReasonTf && initSig.ceTf && Array.isArray(initSig.ceReasons)) initSig.ceReasons.forEach(function(r) { m[r] = initSig.ceTf; }); return m; })()), fCeRTf = _useStateCRT[0], setFCeRTf = _useStateCRT[1];   // 理由ごとの分足 {理由: "1"/"5"/"1,5"} 2026-11-20b
  var _fCeRList = function() { return (fCeReasons || []).filter(Boolean); };
  var _fCeTfU = function() { var u = {}; _fCeRList().forEach(function(r) { String(fCeRTf[r] || "").split(",").forEach(function(t) { if (t) u[t] = 1; }); }); return _EL_TFS.filter(function(t) { return u[t]; }).join(","); };   // 記録全体の分足（従来の ceTf と同じ形＝理由ごとの和）
  var _useStateCETF = useState(initSig.ceTf === "1" || initSig.ceTf === "5" || initSig.ceTf === "1,5" ? initSig.ceTf : ""), fCeTf = _useStateCETF[0], setFCeTf = _useStateCETF[1];   // 確定待ちの理由の分足（"1"/"5"・どちらか1つ）2026-10-31
  var _useStateCET = useState(initSig.ceTopPx != null ? String(initSig.ceTopPx) : ""),   // 直上VAP（株価）2026-10-28
    fCeTopPxRaw = _useStateCET[0], setFCeTopPxRaw = _useStateCET[1];
  // 2026-10-28b 初期値＝水準線値（ユーザー決定）: 自分で変える（入力・▲▼）までは水準線値（＋採用VAP・下記）に追従。保存済みの値がある記録はそれを使う。
  var _useStateCETO = useState(isEdit ? initSig.ceTopPx != null : true),   /* 2026-11-20i 新規はオン（ユーザー指示） */ fCeTopOn = _useStateCETO[0], setFCeTopOn = _useStateCETO[1];   // 直上VAPでエントリーするか（記録ごと・新規はオフ・保存済みの記録はオン）2026-11-12
  useEffect(function() { if (_fCloseSig && fCeTopOn) setFCeTopOn(false); }, [_fCloseSig, fCeTopOn]);   // 確定浮き足残りは直上VAP①を使わない 2026-11-25
  var _useStateCETT = useState(initSig.ceTopPx != null), fCeTopTouched = _useStateCETT[0], setFCeTopTouched = _useStateCETT[1];
  // 2026-10-28c 採用VAP（補正後＝_fAlpha）が1円以上なら、その分も込み＝水準線＋採用VAP（ユーザー決定）。2026-10-29 そこから+10円。
  var _ceTopDef = (function() {
    if (fLevelPrice == null || fLevelPrice === "" || isNaN(Number(fLevelPrice))) return fLevelPrice != null ? String(fLevelPrice) : "";
    var lv = Number(fLevelPrice), a = (_fAlpha != null && !isNaN(Number(_fAlpha)) && Number(_fAlpha) >= 1) ? Number(_fAlpha) : 0;
    return String(Math.round((lv + a + 10) * 100) / 100);   // 2026-10-29 さらに+10円（ユーザー決定・採用VAPの有無に関わらず）
  })();
  var fCeTopPx = fCeTopTouched ? fCeTopPxRaw : _ceTopDef;
  var _ceTouchRef = useRef(initSig.ceTopPx != null), _ceLvRef = useRef(_ceTopDef);
  _ceLvRef.current = _ceTopDef;
  var setFCeTopPx = function(v) { _ceTouchRef.current = true; setFCeTopTouched(true); setFCeTopPxRaw(v); };
  // ▲▼（長押しで連続）: 前の値は関数形で読む＝長押し中も1円ずつ進む。最初の1回は初期値（水準線＋採用VAP）から。
  var _ceTopStep = function(d) {
    var first = !_ceTouchRef.current; _ceTouchRef.current = true; setFCeTopTouched(true);
    setFCeTopPxRaw(function(v) { var b0 = first ? (parseFloat(_ceLvRef.current) || 0) : (parseFloat(v) || 0); return String(Math.max(0, Math.round((b0 + d) * 100) / 100)); });
  };
  // 直上VAPの水準線比（計算用）。株価・水準線値のどちらかが無ければ null。
  // 2026-11-26 分割（B・D・F）の EP② の補正（VAP補正・RN補正）は EP② の箱で（ユーザー指示）。null＝自動（VAP補正＝従来の自動・RN補正＝新規は設定値／既存は0）。
  var _useStateEP2A = useState(isEdit && initSig.ep2VapAdj != null && initSig.ep2VapAdj !== "" ? Number(initSig.ep2VapAdj) : null), fEp2Adj = _useStateEP2A[0], setFEp2Adj = _useStateEP2A[1];
  var _useStateEP2R = useState(isEdit && initSig.ep2RnAdj != null && initSig.ep2RnAdj !== "" ? Number(initSig.ep2RnAdj) : null), fEp2Rn = _useStateEP2R[0], setFEp2Rn = _useStateEP2R[1];
  var _fEp2Of = function(px) {   // EP②の株価 → { auto（VAP補正の自動値）, adj, tier, rn }
    var p = Number(px); if (px === "" || px == null || isNaN(p)) return null;
    var auto = (_vapMode && fVap !== "" && !isNaN(Number(fVap))) ? _ceTopVapAdj(fVapAdj, _fVapEx, p) : 0;
    var adj = (_vapMode && fVap !== "" && !isNaN(Number(fVap)) && fEp2Adj != null) ? fEp2Adj : auto;
    var tier = _rnTierOfPrice(Math.round((p + adj) * 100) / 100);
    var rn = fEp2Rn != null ? fEp2Rn : (isEdit ? 0 : (tier ? _rnAdjSetting(data, tier) : 0));
    return { auto: auto, adj: adj, tier: tier, rn: rn };
  };
  var _useStateEQF = useState(!(isEdit && initSig.eqFill === false)), fEqFill = _useStateEQF[0], setFEqFill = _useStateEQF[1];   // 2026-11-26 実エントリー「あり」で同値の足：約定した（true・初期）／しなかった
  var _fCeTopRel = (function() {
    if (!fCeTopOn || fCeTopPx === "" || fLevelPrice === "" || fLevelPrice == null) return null;
    var p = Number(fCeTopPx), lv = Number(fLevelPrice);
    if (_kdBLike(fKakudo)) { var _e2 = _fEp2Of(fCeTopPx); return (isNaN(p) || isNaN(lv) || !_e2) ? null : Math.round((p - lv + _e2.adj + _e2.rn) * 100) / 100; }   // B・F の直上VAP＝EP②
    var adj = (_vapMode && fVap !== "" && !isNaN(Number(fVap))) ? _ceTopVapAdj(fVapAdj, _fVapEx, p) : 0;   // 2026-11-24 ①の例外とは別に判定（_epCeTopRel と同じ）。2026-11-20v 直上VAPにもVAP補正（保存値 _epCeTopRel と同じ）
    return (isNaN(p) || isNaN(lv)) ? null : Math.round((p - lv + adj) * 100) / 100;
  })();
  // 確度D の②＝EP①の約定値より〇円上（signal.ce2Off）2026-11-22b。初期値＝設定 custom.ce2OffDef（既定10円）。
  var _useStateCE2 = useState(_ce2OffOf(initSig) != null ? _ce2OffOf(initSig) : _ce2OffDef(data)), fCe2Off = _useStateCE2[0], setFCe2Off = _useStateCE2[1];
  var _fCe2OffOk0 = fCe2Off != null && fCe2Off !== "" && !isNaN(Number(fCe2Off)) && Number(fCe2Off) > 0;
  // 2026-11-24 確度Dの②の方式（ユーザー選択「ノブで2択・新規の初期は直上VAP②」）："top"＝直上VAP②（株価・signal.ce2TopPx）／"off"＝EP①の約定値＋〇円（ce2Off）。
  //   既存の記録は保存されている方（ce2TopPx があれば top・ce2Off だけなら off）。直上VAP②の初期値＝直上VAP①＋10円（直上VAP①が無ければ 基準ライン＋20円）・②を触るまでは①に追従。
  var _useStateCE2M = useState(_ce2IsTop(initSig) ? "top" : (_ce2OffOf(initSig) != null ? "off" : "top")), fCe2Mode = _useStateCE2M[0], setFCe2Mode = _useStateCE2M[1];
  var _useStateCE2T = useState(_ce2IsTop(initSig) ? String(initSig.ce2TopPx) : null), fCe2TopPxRaw = _useStateCE2T[0], setFCe2TopPx = _useStateCE2T[1];   // null＝まだ触っていない（初期値に追従）
  var _ce2AutoVal = (function() {
    var tp = (fCeTopOn && fCeTopPx !== "" && !isNaN(Number(fCeTopPx))) ? Number(fCeTopPx) : null, lv = (fLevelPrice !== "" && fLevelPrice != null && !isNaN(Number(fLevelPrice))) ? Number(fLevelPrice) : null;
    return tp != null ? String(Math.round((tp + 10) * 100) / 100) : (lv != null ? String(Math.round((lv + 20) * 100) / 100) : "");
  })();
  var fCe2TopPx = fCe2TopPxRaw != null ? fCe2TopPxRaw : _ce2AutoVal;
  var _ce2TopStep = function(d) { var b0 = parseFloat(fCe2TopPx) || 0; setFCe2TopPx(String(Math.max(0, Math.round((b0 + d) * 100) / 100))); };
  // 直上VAP②の 基準ライン比（計算用・VAP補正は直上VAP①と同じ＝_epCe2Rel と同じ）
  var _fCe2Rel = (function() {
    if (fCe2TopPx === "" || fLevelPrice === "" || fLevelPrice == null) return null;
    var p = Number(fCe2TopPx), lv = Number(fLevelPrice), _e2 = _fEp2Of(fCe2TopPx);   // 2026-11-26 EP②の補正
    return (isNaN(p) || isNaN(lv) || !_e2) ? null : Math.round((p - lv + _e2.adj + _e2.rn) * 100) / 100;
  })();
  // 2026-11-25 直上VAP①オフなら②＝EP①の約定値＋〇円（ce2Off）・オンなら直上VAP②（ユーザー指示）。既存の記録で直上VAP①オフ＋直上VAP②保存済みは、直上VAP①を触るまでそのまま（_fCe2Keep）。
  var _useStateCE2K = useState(isEdit && _ce2IsTop(initSig) && initSig.ceTopPx == null), _fCe2Keep = _useStateCE2K[0], _setFCe2Keep = _useStateCE2K[1];
  var _ce2TopOnRef = useRef(fCeTopOn);
  useEffect(function() { if (_ce2TopOnRef.current !== fCeTopOn) { _ce2TopOnRef.current = fCeTopOn; if (_fCe2Keep) _setFCe2Keep(false); } }, [fCeTopOn]);
  // 2026-11-25b 直上VAP①オンでも②を「EP①の約定値＋〇円」にできる（ユーザー指示・EP②の見出しの2択）。新規は直上VAP②（v754 ユーザー指示）・既存は保存どおり（直上VAP②が保存済みなら直上VAP②）。
  var _useStateCE2U = useState(!!(isEdit && !_ce2IsTop(initSig) && _ce2OffOf(initSig) != null)), fCe2UseOff = _useStateCE2U[0], setFCe2UseOff = _useStateCE2U[1];
  var _fCe2CanTop = fKakudo === "D" && !_fCloseSig && (fCeTopOn || _fCe2Keep);   // 直上VAP②を選べるとき（このときだけ2択を出す）
  var _fCe2Top = _fCe2CanTop && !fCe2UseOff;   // 2026-11-24b Dの②は直上VAP②だけ（ユーザー指示「Dは分割・EP①＝確定待ちor直上VAP①・EP②＝直上VAP②」・＋〇円方式と切替は廃止＝fCe2Mode は使わない）
  var _fCe2TopOk = fCe2TopPx !== "" && !isNaN(Number(fCe2TopPx)) && Number(fCe2TopPx) > 0;
  var _fCe2OffOk = _fCe2Top ? _fCe2TopOk : _fCe2OffOk0;   // ②が入力済みか（方式ごと）
  var _fCe2SaveOff = (fKakudo === "D" && !_fCe2Top && _fCe2OffOk0) ? Number(fCe2Off) : null, _fCe2SaveTop = (_fCe2Top && _fCe2TopOk) ? Number(fCe2TopPx) : null;
  // 2026-11-26 EP②の補正（分割）：EP②の株価（B・F＝直上VAP・D＝直上VAP②）があるときだけ保存
  var _fEp2Px = _kdBLike(fKakudo) ? ((fCeOn && fCeTopOn && fCeTopPx !== "" && !isNaN(Number(fCeTopPx))) ? fCeTopPx : null) : ((fKakudo === "D" && _fCe2Top && _fCe2TopOk) ? fCe2TopPx : null);
  var _fEp2Cur = _fEp2Px != null ? _fEp2Of(_fEp2Px) : null;
  var _fEp2SaveAdj = (_fEp2Cur && fEp2Adj != null && _vapMode && fVap !== "") ? fEp2Adj : null;
  var _fEp2SaveRn = _fEp2Cur ? ((fEp2Rn != null || !isEdit) ? _fEp2Cur.rn : null) : null;
  // 2026-11-20z4 Bは EP の位置・H1/H2 を①（基準ライン＝確定待ちしない）で決める（_epFormState）。②の確定待ちの表示だけ _epFormStateCe。
  // 2026-11-30 OS1〜OS5の始値（確定待ちは次の足の始値で約定）：CAの1分足が読めていればそこから・無ければ保存済み（時刻が同じときだけ）
  var _fLegOpen = (function() {
    var o = (caLine && caLine.st === "ok") ? _legOpenFromCa(caLine, fTime) : null;
    if (o) return o;
    var lo = isEdit ? initSig.legOpen : null;
    return (lo && _snlTm(lo.t) != null && _snlTm(lo.t) === _snlTm(fTime)) ? lo : null;
  })();
  var _mkEpFS = function(_useCe) {
    if (!isV2Form) return null;
    var _av = _fAlpha;
    var _o1 = (fOsVal !== "" && !isNaN(Number(fOsVal))) ? Number(fOsVal) : null;
    var _o2 = (fOs2High !== "" && !isNaN(Number(fOs2High))) ? (fOs2HighSign === "-" ? -Number(fOs2High) : Number(fOs2High)) : null;
    var _o3 = (fOs3High !== "" && !isNaN(Number(fOs3High))) ? (fOs3HighSign === "-" ? -Number(fOs3High) : Number(fOs3High)) : null;
    // 2026-11-26 同値（高値＝α値）は届かない扱い（_epHit と同じ）。実エントリー「あり」だけ同値でも届く（ユーザー指摘のバグ：フォームだけ同値を届いた扱いにして確定待ちの足を手前に保存していた）
    var _eqHit = fEntered === true && fEqFill !== false;
    var _o1R = _av != null && _o1 != null && (_o1 > _av || (_eqHit && _o1 === _av));
    var _o2R = _av != null && _o2 != null && (_o2 > _av || (_eqHit && _o2 === _av));
    var _o3R = _av != null && _o3 != null && (_o3 > _av || (_eqHit && _o3 === _av));
    var _cOf = function(v, sg) { return (v !== "" && !isNaN(Number(v))) ? (sg === "-" ? -Number(v) : Number(v)) : null; };
    var _cs = [_cOf(fOsConfVal, fOsConfSign), _cOf(fOs2Conf, fOs2ConfSign), _cOf(fOs3Conf, fOs3ConfSign)];
    var _rs = [_o1R, _o2R, _o3R];
    var k0 = _o1R ? 0 : _o2R ? 1 : _o3R ? 2 : -1;   // α値に届いた最初の足（チェック欄が指す足）
    // 確定待ちの足（k0・チェック欄）で終値がα以下ならその足では入らず次の足へ（_epResolveと同じ規約）。
    var epIdx = -1, ce = false, top = false, skipIdx = -1, _hs = [_o1, _o2, _o3];
    if (_useCe && _fCeActive && fCeOn && _fCloseSig && (_o1 != null || _cs[0] != null)) { k0 = 0; epIdx = 0; ce = _cs[0] != null; }   // 確定浮き足残り＝OS1の終値で必ず入る（_epResolve と同じ）2026-11-25
    for (var _ki = (epIdx === 0 ? 3 : 0); _ki < 3; _ki++) {
      if (!_rs[_ki]) continue;
      if (_useCe && _fCeActive && _ki === k0 && fCeOn) {   // 確定待ちはチェック欄の足（k0）だけ 2026-10-19
        if (_fCeTopRel != null && _fCeTopRel > _av && _hs[_ki] != null && (_hs[_ki] > _fCeTopRel || (_eqHit && _hs[_ki] === _fCeTopRel))) { ce = true; top = true; epIdx = _ki; break; }   // 直上VAPに届いた＝即エントリー（_epResolveと同じ規約）2026-10-28
        if (_cs[_ki] != null && !(_cs[_ki] > _av)) { skipIdx = _ki; continue; }
        if (_cs[_ki] != null) ce = true;
      }
      epIdx = _ki; break;
    }
    var nx = false, ceBar = -1, _nxPx = null;   // 2026-11-30 確定待ちで終値＞α → 次の足の始値で約定・EP足は次の足（_epResolve と同じ）
    if (_useCe && ce && !top && epIdx >= 0 && epIdx < 4 && _fLegOpen) {
      var _nv = _fLegOpen.o[epIdx + 1], _lvN = parseFloat(fLevelPrice);
      if (_nv != null && !isNaN(Number(_nv)) && !isNaN(_lvN)) { ceBar = epIdx; epIdx = epIdx + 1; nx = true; _nxPx = Math.round((Number(_nv) - _lvN) * 100) / 100; }
    }
    var showOs2 = _av != null && _o1 != null && epIdx !== 0;
    var showOs3 = showOs2 && _o2 != null && epIdx !== 1;
    var judge = epIdx >= 0 ? (function() { for (var _jx = 0; _jx < (nx ? ceBar : epIdx); _jx++) { if (fNxs[_jx] === "×") return "x"; } return "ok"; })()
      : (_o3 != null ? "miss" : null);
    var _hN = function(v, sg) { return (v !== "" && v != null && !isNaN(Number(v))) ? (sg === "+" ? -Number(v) : Number(v)) : null; };   // OS4・OS5（hold欄）は符号の向きが逆（_epLegs と同じ）
    var epHigh = epIdx === 0 ? _o1 : epIdx === 1 ? _o2 : epIdx === 2 ? _o3 : epIdx === 3 ? _hN(fHoldHighVal, fHoldHighSign) : epIdx === 4 ? _hN(fHold2HighVal, fHold2HighSign) : null;
    var _ecr = epIdx === 0 ? [fOsConfVal, fOsConfSign] : epIdx === 1 ? [fOs2Conf, fOs2ConfSign] : epIdx === 2 ? [fOs3Conf, fOs3ConfSign] : null;
    var epConf = epIdx === 3 ? _hN(fHoldWidthVal, fHoldWidthSign) : epIdx === 4 ? _hN(fHold2WidthVal, fHold2WidthSign)
      : (_ecr && _ecr[0] !== "" && !isNaN(Number(_ecr[0]))) ? (_ecr[1] === "-" ? -Number(_ecr[0]) : Number(_ecr[0])) : null;
    var px = top ? _fCeTopRel : nx ? _nxPx : (ce && epConf != null) ? epConf : _av;   // 約定値（確定足エントリーは次の足の始値〔無ければ終値〕・直上VAPに届いたら直上VAP）
    return { alpha: _av, o1: _o1, o2: _o2, o3: _o3, epIdx: epIdx, judge: judge, showOs2: showOs2, showOs3: showOs3, epHigh: epHigh, epConf: epConf, k0: k0, ce: ce, top: top, skipIdx: skipIdx, px: px, nx: nx, ceBar: ceBar };
  };
  var _fBForm = _kdBLike(fKakudo) && !!fCeOn && _fCeActive;
  var _fSplitForm = _kdSplit(fKakudo) && !!fCeOn && _fCeActive;   // 確度B・D（分割）の金額表示 2026-11-22
  var _epFormStateCe = _mkEpFS(true);
  var _epFormState = _fBForm ? _mkEpFS(false) : _epFormStateCe;
  var _fK0 = _epFormState ? _epFormState.k0 : -1;
  // 2026-10-19 確定待ちは手動のみ＝時刻による自動判定（旧・新規記録のeffect）は撤去。新規の初期値はオフ。
  // 旧名互換の導出値（次足期待度fNxsを現在のEP位置で解決）2026-07-06: fOs1Exp/fOs2Exp=OS1/OS2スロットの生値（保存はEP位置でゲート）・fHoldExp/fHold2Exp=EP足/EP+1足の引けの判断（=旧H1期待/H2期待）。
  // state直読みだった既存コード（プレビュー_fVSig・保存・損益変化効果・非表示バッジ・バリデーション）はこの導出値で無改修に動く。
  var fOs1Exp = fNxs[0] || null, fOs2Exp = fNxs[1] || null;
  var _fEpIdxLive = _epFormState ? _epFormState.epIdx : -1;
  var fHoldExp = _fEpIdxLive >= 0 ? (fNxs[_fEpIdxLive] || null) : null;
  var fHold2Exp = _fEpIdxLive >= 0 ? (fNxs[_fEpIdxLive + 1] || null) : null;

  // ===== 見送り理由(skipMemo)を必須にするか＝単一源 2026-08-12 =====
  // バリデーション(handleSaveの_vm)とUI(必須バッジ・案内文)の両方がこれを見る＝片方だけ直して食い違うのを防ぐ。
  // 必須にするのは次の3つを全部満たすときだけ:
  //   ①新規(!isEdit) … 既存の見送り記録は全部が理由なしなので、編集でも必須にすると「昔の記録を開いて別項目を直す→保存できない」になる。
  //   ②選定外でない(!_indDataOnlyCand) 2026-08-12b … 日替わり銘柄の候補で、その日の「本日の取引銘柄」でないもの。
  //      そもそも張り付いて見ていた日ではないので「選定外」としか書きようがない。合計算入OFF既定と同じ判定を流用。
  //   ③EPに到達している(_fEpIdxLive >= 0) 2026-08-12d … 未達＝α（EP）に届かず入りようが無かった記録。
  //      「入れたのに入らなかった」判断ではないので理由を書かせる意味がない。判定は_epReachedAt(保存済み記録側)と同義＝epIdx>=0。
  //   ④×宣言していない(!_fXSkipLive) 2026-08-24（ユーザー決定・②③に追加）… E：×＝EPには到達したがEPより手前の足で×を出した記録。
  //      2026-08-12d は「自分で降りると決めたのだから理由が要る」として必須のままにしていた（旧注記をここで置き換え）が、実際には3点かみ合っていない:
  //      (a) 選択肢（見逃し/エントリー迷い/市場見れず/EPミス）は全部「入りそこねた」系で、**意図して降りた**記録に当たるものが無い
  //          ＝実態と違う「見逃し」を付けさせることになる。
  //      (b) 月間・週間タブの見送り件数(app-06 skip)は_epReachedAtで数えるので×見送りもそこに入るが、その列の定義は
  //          「EPに到達したのに入らなかった＝**入れたのに入らなかった**判断」。×宣言は「入らないと決めた」なので別物。
  //          しかも金額側は_elHoldFinalPartsが×見送り(_epIsXSkip)でnullを返す＝**件数だけ乗って金額は0**という非対称になっている。
  //      (c) 「なぜ降りたか」は次足期待度×そのものが記録で、🔬深掘りの「🚫 次足期待度×（見送り）の分析」が別建てで扱っている。
  //      ⚠️任意にするだけ＝書きたいときは書ける。**保存済み記録の扱いも集計側も一切変えていない**（変えたのはこの必須判定だけ）。
  var _fXSkipLive = !!(isV2Form && _epFormState && _epFormState.judge === "x");   // 旧記録(非v2)はjudgeを持たない＝従来どおり必須
  // 見送りが点いているか 2026-10-18＝あり/スルーでなく、要審議なら見送り併用(fRevSkip)のとき。見送り理由欄・必須・保存の判定はこれが単一源。
  // 2026-12-02b 選定外の銘柄（見出しの右に橙の札・見逃しは選べない＝見送り扱い）
  var _fSelOutCand = !!(fStock && fDate && _elSelOutRec(data, { stock: fStock, date: fDate }));
  var _fSkipOn = !fEntered && fThru !== true;   // 2026-11-29f 要審議はチェック欄（4択とは別）＝要審議でも見送り/見逃しは見送り/見逃し
  var _uMissed = useState(initSig.missed === true), fMissed = _uMissed[0], setFMissed = _uMissed[1];   // 見逃し（気づかなかった）2026-11-29e
  var _uEntPk = useState(!!isEdit), fEntPicked = _uEntPk[0], setFEntPicked = _uEntPk[1];   // 新規は実エントリーの選択が必須 2026-11-29e
  var _fMw = (fMissed && !_fSelOutCand) ? "見逃し" : "見送り";
  var _skipMemoReq = !isEdit && !_indDataOnlyCand && !_fSelOutCand && _fEpIdxLive >= 0 && !_fXSkipLive;   // 2026-12-02c 選定外は「選定外のためEできず」＝理由は要らない（ユーザー決定）
  // 必須でないとき、なぜ任意なのかを画面に出すためのラベル（編集時は理由を出さない＝既存記録では常に任意なので説明不要）。
  // 未達(_fEpIdxLive<0)と×宣言は排他（未達ならjudgeは"miss"）なので、この順に並べても競合しない。
  var _skipOptReason = (_skipMemoReq || isEdit) ? null : ((_indDataOnlyCand || _fSelOutCand) ? "選定外" : (_fEpIdxLive < 0 ? "未達" : (_fXSkipLive ? "×宣言" : null)));

  // v2(EP起算)はE判定ベース: miss=E未達or×見送り。損切り判定はEP足高値基準。
  var _fMiss = (isV2Form && _epFormState) ? (_epFormState.judge === "miss" || _epFormState.judge === "x")
    : (_fAlpha != null && Number(fOsVal) >= 0 && Number(fOsVal) < _fAlpha);
  // 損切りライン接触でもその足の次足期待度が○なら持ち続ける（stopHold・新規記録と目印済み記録のみ）→「損切り済」ロック/自動選択の対象外。×・△は従来どおり損切り済。
  var _fStopHoldOn = !isEdit || initSig.stopHold === true || _stopAutoIdx >= 0;
  var _fNxHold = function(abs) { return !!(_fStopHoldOn && isV2Form && abs != null && abs >= 0 && abs <= 3 && fNxs[abs] === "\u25CB"); };
  var _fPlanStopNow = (isV2Form && _epFormState)
    ? (_epFormState.judge === "ok" && !_epFormState.ce && _epFormState.epHigh != null && _fAlpha != null && (_epFormState.epHigh - _fAlpha) >= _fCutLine && !_fNxHold(_epFormState.epIdx))   // 確定足エントリーはEP足で損切りしない（接触は次の足から）
    : (Number(fOsVal) > 0 && _fAlpha != null && (Number(fOsVal) - _fAlpha) >= _fCutLine);
  // OS1〜5固定欄（scheme:3）: ミラー同期は廃止。hold*/hold2*欄=常に4・5本目の実データ。
  // フォーム状態を仮想signal化し、H1/H2のプレビュー損益・損切り判定は共通ヘルパー（表と同一基準）で算出する。
  // 2026-11-20z3 フォームの金額表示の倍率：Dは株数の分（×株数/100）・ほかは1000株換算（×_SN_K）＝_snKFac と同じ（保存値は100株のまま）
  var _fKf = fKakudo === "E" ? _dSharesClamp(fDShares) / 100 : _SN_K, _fKLbl = fKakudo === "E" ? _dSharesClamp(fDShares) + "株" : "1000株換算";
  var _fVSig = {
    stopHold: _fStopHoldOn ? true : undefined,   // 損切り接触でも次足期待度○なら持ち続ける（保存後の表と同じ判定に揃える）
    ceOn: _fCeActive ? !!fCeOn : undefined, ceIdx: (_fCeActive && _fK0 >= 0) ? _fK0 : null, time: fTime || "",   // 5分足確定足エントリー（保存値と同じ）
    legOpen: _fLegOpen || undefined,   // OS1〜OS5の始値（確定待ちは次の足の始値で約定）2026-11-30
    ep2VapAdj: _fEp2SaveAdj != null ? _fEp2SaveAdj : undefined, ep2RnAdj: _fEp2SaveRn != null ? _fEp2SaveRn : undefined,   // EP②の補正 2026-11-26
    entered: fEntered === true ? true : undefined, eqFill: (fEntered === true && fEqFill === false) ? false : undefined,   // 同値で約定したか 2026-11-26
    kakudo: fKakudo || undefined, bRatio: _kdSplit(fKakudo) ? _fBR : undefined, dShares: _kdShares(fKakudo) ? fDShares : undefined,   // エントリー確度（保存値と同じ＝B・Dは損益を混ぜる）2026-11-20
    ce2Off: _fCe2SaveOff, ce2TopPx: _fCe2SaveTop,   // 確度Dの②＝EP①＋〇円 or 直上VAP②（保存値と同じ）2026-11-22b・2026-11-24
    ceTopPx: (fCeOn && fCeTopOn && fCeTopPx !== "" && !isNaN(Number(fCeTopPx))) ? Number(fCeTopPx) : null,   // 直上VAP（保存値と同じ）2026-10-28
    levelPrice: fLevelPrice !== "" && !isNaN(Number(fLevelPrice)) ? Number(fLevelPrice) : null,
    vapVal: (_vapMode && fVap !== "" && !isNaN(Number(fVap))) ? Number(fVap) : null, vapAdj: (_vapMode && fVap !== "" && fVapAdj && !_fCsNoAdj) ? fVapAdj : null, closeEp: _fCloseSig ? true : null,   // 直上VAP・確度Dの②のVAP補正（保存値と同じ）2026-11-22
    scheme: 3, alphaVal: _fAlpha, difficulty: fDifficulty || null,
    osVal: (fOsVal !== "" && !isNaN(Number(fOsVal))) ? Number(fOsVal) : null,
    osConfVal: (fOsConfVal !== "" && !isNaN(Number(fOsConfVal))) ? Number(fOsConfVal) : null, osConfSign: fOsConfSign || null,
    os2High: (fOs2High !== "" && !isNaN(Number(fOs2High))) ? Number(fOs2High) : null, os2HighSign: fOs2HighSign || null,
    os2Conf: (fOs2Conf !== "" && !isNaN(Number(fOs2Conf))) ? Number(fOs2Conf) : null, os2ConfSign: fOs2ConfSign || null,
    os3High: (fOs3High !== "" && !isNaN(Number(fOs3High))) ? Number(fOs3High) : null, os3HighSign: fOs3HighSign || null,
    os3Conf: (fOs3Conf !== "" && !isNaN(Number(fOs3Conf))) ? Number(fOs3Conf) : null, os3ConfSign: fOs3ConfSign || null,
    holdHighVal: fHoldHighVal !== "" ? Number(fHoldHighVal) : null, holdHighSign: fHoldHighSign || null,
    holdWidth: fHoldWidthVal !== "" ? Number(fHoldWidthVal) : null, holdWidthSign: fHoldWidthSign || null,
    hold2HighVal: fHold2HighVal !== "" ? Number(fHold2HighVal) : null, hold2HighSign: fHold2HighSign || null,
    hold2Width: fHold2WidthVal !== "" ? Number(fHold2WidthVal) : null, hold2WidthSign: fHold2WidthSign || null,
    os1Exp: fOs1Exp || null, os2Exp: fOs2Exp || null,
    holdExp: fHoldExp || null, hold2Exp: fHold2Exp || null,
    nextExp1: fNxs[0] || null, nextExp2: fNxs[1] || null, nextExp3: fNxs[2] || null, nextExp4: fNxs[3] || null
  };
  var _fEpRes = (_fAlpha != null) ? _epResolve(_fVSig, _fAlpha) : null;
  // ⏱ 時間被り 2026-11-26：今の中身で同じ日のほかの記録と枠が重なるか（全銘柄横断）。合計に入らない記録（スルー・仮シグナル・選定外）は出さない。
  var _uCollSel = useState(null), fCollSel = _uCollSel[0], setFCollSel = _uCollSel[1];
  var _uKiki = useState(_elKikiOf(initSig)), fKiki = _uKiki[0], setFKiki = _uKiki[1];   // 🛡 危機一髪の種類 2026-11-29b
  // 🛡 危機一髪のチップ 2026-11-29c（ユーザー指示：確度＝確度の選択欄の右・スルー/見逃し＝実エントリーの選択肢の真下）。押すと選ぶ／外す。金額＝その入り方なら（1000株・×無視）・線以下は赤字の「候補」
  var _fKikiChip = function(k) {
    var _bb = null, _v = null;
    try { var _bs = Object.assign({}, _fVSig, { passThrough: fThru === true ? true : undefined, entered: fEntered === true ? true : undefined }); _bb = _elBigAvoid(data, _bs); _v = _elBigAvoidVals(_bs); } catch (eK) {}
    var on = fKiki.indexOf(k) >= 0, cand = !!(_bb && _bb[k]), amt = _v ? (k === "kd" ? _v.kdAlt : _v.missAlt) : null;
    var tip = (k === "kd" ? "確度を間違えれば大損失だった（確度A＝基準ラインで即指値・1000株・×無視なら " : (fThru === true ? "スルー" : _fMw) + "したが実エントリーしていたら大損失だった（記録の確度どおり・1000株・×無視なら ") + (amt == null ? "—" : _elPnlFmt(Math.round(amt))) + "）" + (cand ? "＝候補" : "");
    return React.createElement("label", { key: "kiki_" + k, title: tip, style: { display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11.5, fontWeight: 800, color: "#0F766E", cursor: "pointer", whiteSpace: "nowrap", padding: "2px 6px", borderRadius: 6, background: cand && !on ? "#FEF2F2" : "transparent" } },
      _elKikiLogo(15), "危機一髪",
      React.createElement("input", { type: "checkbox", checked: on, onChange: function() { setFKiki(on ? fKiki.filter(function(x) { return x !== k; }) : fKiki.concat([k])); }, style: { margin: "0 0 0 2px", cursor: "pointer" } }));
  };
  var _fCollPv = (function() {
    try {
      if (!isV2Form || !fTime || !fDate || !fStock || fThru === true || _fIsProv) return null;
      if ((typeof _dsTrioMode === "function" && _dsTrioMode(fDate)) ? !_dsInTotal(data, fDate, fStock) : fIncl === false) return null;
      var _ms = Object.assign({}, _fVSig, { id: isEdit ? initSig.id : "__new__", tag: fTags[0] || "", tags: fTags.slice(), includeInTotal: true });
      return _elCollPreview(data, fStock, fDate, _ms, _fCutLine, isEdit ? _elCollKey(initial.stock, initial.date, initSig) : null);
    } catch (eCp) { return null; }
  })();
  // 足i（0〜4）の現在の役割（EP/H1/H2/null）。EP枠はOS1〜3のまま・H1/H2はEPの次・その次の足。
  var _fRoleOf = function(i) {
    var e = _epFormState ? _epFormState.epIdx : -1;
    if (e < 0) return null;
    return i === e ? "EP" : i === e + 1 ? "H1" : i === e + 2 ? "H2" : null;
  };
  var _fH1StopNow = !!(_fEpRes && _fEpRes.judge === "ok" && _fEpRes.h1 && _fEpRes.h1.h != null && _fAlpha != null && (_fEpRes.h1.h - _fEpRes.px) >= _fCutLine && !_fNxHold(_epFormState ? _epFormState.epIdx + 1 : -1));
  var _fHoldHighOverA = (_fAlpha != null && fHoldHighSign === "-" && fHoldHighVal !== "" && (Number(fHoldHighVal) || 0) >= _fAlpha);
  // H1までE基準未達でもHold2期待度欄・Hold2欄は表示して入力可能にする（表側は _elH2Miss が従来どおり「ー（H１までE基準未達）」表示）
  // E未達(OS1〜3でα未到達)が確定したらHold1/2欄ごと非表示（ノートレード=H足は存在しない・保存も不要）。
  // E=×（×宣言後の到達）は参考データとしてH欄を表示維持。判定待ち(judge null)も表示。
  var _fHideHold = !!(isV2Form && _epFormState && _epFormState.judge === "miss");
  var _fH2Hidden = _fHideHold;
  // 旧基準の「H1までE基準未達→非考慮」注記はEP起算では廃止（E未達なら欄ごと消えるため）。
  var _fH2NonConsider = isV2Form ? false : (_fMiss && !_fHoldHighOverA);
  var _fMissEl = React.createElement("span", {
    style: { display: "inline-block", padding: "5px 14px", fontSize: 13, fontWeight: 700,
      color: "#6D28D9", background: "#EDE9FE", borderRadius: 6, border: "1px solid #C4B5FD" }
  }, "E基準未達のため非表示");
  var _fH2MissEl = React.createElement("span", {
    style: { display: "inline-block", padding: "5px 14px", fontSize: 13, fontWeight: 700,
      color: "#6D28D9", background: "#EDE9FE", borderRadius: 6, border: "1px solid #C4B5FD" }
  }, "H１までE基準未達のため非表示");
  // H期待度×（撤退）→ 結果損益欄は「期待度×のため非表示」。
  var _fHoldXEl = React.createElement("span", {
    style: { display: "inline-block", padding: "5px 14px", fontSize: 13, fontWeight: 700,
      color: "#B45309", background: "#FEF3C7", borderRadius: 6, border: "1px solid #FCD34D" }
  }, "次足期待度×のため非表示");

  
  useEffect(function() {
    if (!fEntered) return;
    var inV = parseFloat(fPriceIn);
    var outV = parseFloat(fPriceOut);
    if (!fPriceIn || !fPriceOut || isNaN(inV) || isNaN(outV)) return;
    var shares = parseInt(fShares) || 100;
    
    var diff = fTradeType === "空売"
      ? (inV - outV) * shares
      : (outV - inV) * shares;
    var absVal = Math.round(Math.abs(diff));
    setFRealSign(diff >= 0 ? "+" : "-");
    setFReal(String(absVal));
  }, [fPriceIn, fPriceOut, fShares, fTradeType, fEntered]);

  // 2026-08-04 Entry-OS値/Exit-OS値＝「価格 − 水準線値」で自動入力（ユーザー要望）。実現損益の自動計算と同じ作り。
  // 符号は水準線比＝価格が水準線より上なら↑(+)・下なら↓(-)・同値は符号なし。
  // 価格か水準線が空のときは何もしない＝手入力時代の保存値を消さない（欄には保存値がそのまま出る）。
  useEffect(function() {
    if (!fEntered) return;
    var lv = parseFloat(fLevelPrice);
    if (fLevelPrice === "" || isNaN(lv)) return;
    var _fill = function(priceStr, curSign, curVal, setSign, setVal) {
      var p = parseFloat(priceStr);
      if (priceStr === "" || isNaN(p)) return;
      var d = Math.round((p - lv) * 100) / 100;
      var s = d === 0 ? null : (d > 0 ? "+" : "-");
      var v = String(Math.abs(d));
      if (curSign !== s) setSign(s);
      if (curVal !== v) setVal(v);
    };
    _fill(fPriceIn, fEntryOsSign, fEntryOsVal, setFEntryOsSign, setFEntryOsVal);
    _fill(fPriceOut, fExitOsSign, fExitOsVal, setFExitOsSign, setFExitOsVal);
  }, [fPriceIn, fPriceOut, fLevelPrice, fEntered]);

  
  useEffect(function() {
    // v2(EP起算): EP足の高値・確定値からEP損益/想定値幅を算出（EP=OS2/3でも正しい値・損益変化の自動選択の比較元にもなる）
    if (isV2Form && _epFormState) {
      var _efp = _epFormState;
      if (_efp.judge !== "ok" || _efp.alpha == null || _efp.epHigh == null) {
        var _z = (_efp.judge === "miss" || _efp.judge === "x") ? "0" : "";
        setFEstWidthSign(null); setFEstWidthVal(_z);
        setFPlanSign(null); setFPlan(_z); return;
      }
      var _dfe = _efp.epHigh - _efp.alpha;
      // 2026-07-29d 終値撤退方式へ追従（EPチップ_epPnlChip・_elDynPlanned(app-05:3754)と同じ式）: ラインに触れてもEP足の終値で撤退するので、
      //   想定値幅・EP損益は損切りの有無にかかわらず「α−EP足の終値」。旧実装の -(高値−α)×100（＝ラインで約定する前提）は
      //   終値が未入力のときだけの保守的フォールバックへ降格＝入力中に出る額と保存後に表・集計が出す額が食い違わない。
      if (_efp.epConf == null) {
        if (_dfe >= _fCutLine) {
          setFEstWidthSign("-"); setFEstWidthVal(String(_dfe));
          setFPlanSign("-"); setFPlan(String(Math.round(_dfe * 100))); return;
        }
        setFEstWidthSign(null); setFEstWidthVal(""); return;
      }
      var _we = _efp.px - _efp.epConf;   // 確定足エントリーは約定値＝終値（EP損益0）
      var _ws = _we === 0 ? null : (_we > 0 ? "+" : "-");
      setFEstWidthSign(_ws); setFEstWidthVal(String(Math.abs(_we)));
      if (_ws == null) { setFPlanSign(null); setFPlan("0"); return; }
      var _pa = Math.round(Math.abs(_we) * 100);
      setFPlanSign(_pa === 0 ? null : _ws); setFPlan(String(_pa));
      return;
    }
    var ck = fStock + "_" + fDate;
    var cd = data.charts && data.charts[ck];
    var av = _fAlpha;
    var osV = Number(fOsVal) || 0;
    if (av != null && osV >= 0 && osV < av) {
      setFEstWidthSign(null); setFEstWidthVal("0");
      setFPlanSign(null); setFPlan("0"); return;
    }
    var cutL1 = Infinity;   // 2026-11-16 損切り撤去
    if (av != null && osV > 0 && osV - av >= cutL1) {
      setFEstWidthSign("-"); setFEstWidthVal(String(osV - av));
      setFPlanSign("-"); setFPlan(String(Math.round((osV - av) * 100))); return;
    }
    if (av == null || fOsConfVal === "") { setFEstWidthSign(null); setFEstWidthVal(""); return; }
    var confSigned = fOsConfSign === "+" ? (Number(fOsConfVal) || 0) : fOsConfSign === "-" ? -(Number(fOsConfVal) || 0) : 0;
    var width = av - confSigned;
    var wSign = width === 0 ? null : (width > 0 ? "+" : "-");
    setFEstWidthSign(wSign); setFEstWidthVal(String(Math.abs(width)));
    if (wSign == null) { setFPlanSign(null); setFPlan("0"); return; }
    var planAmt = Math.round(Math.abs(width) * 100);
    setFPlanSign(planAmt === 0 ? null : wSign); setFPlan(String(planAmt));
  }, [fStock, fDate, data, _fAlpha, _fCutLine, fOsConfSign, fOsConfVal, fOsVal, fOs2High, fOs2HighSign, fOs2Conf, fOs2ConfSign, fOs3High, fOs3HighSign, fOs3Conf, fOs3ConfSign, fCeOn, fTime]);   // 5分足確定足（約定値＝終値）が変わったら再計算 2026-10-17

  
  
  
  
  
  
  
  useEffect(function() {
    // v2(EP起算): 内部stateのfResultもEP足基準で更新（損益変化の自動選択effectが参照。保存時はresult=null）
    if (isV2Form && _epFormState) {
      var _efr = _epFormState;
      if (_efr.judge === "miss" || _efr.judge === "x") { setFResult("miss"); return; }
      if (_efr.judge === "ok" && _efr.alpha != null && _efr.epHigh != null) {
        // 2026-07-29d 終値撤退方式へ追従（_elDynResult(app-05:3682)と同じ判定順）: ラインに触れてもEP足の終値で撤退するので、
        //   終値が利益側なら勝ち。旧実装は触れた時点で無条件に ng にしていて、保存後の勝敗（終値基準）と食い違っていた。
        //   終値が未入力のときだけライン接触の事実を優先して ng へ倒す（_elRideVals.stoppedLoss と同じ倒し方）。
        var _dfr = _efr.epHigh - _efr.alpha;
        if (_efr.epConf == null) { if (_dfr >= _fCutLine) setFResult("ng"); return; }
        setFResult(_efr.epConf < _efr.px ? "ok" : _efr.epConf === _efr.px ? "draw" : "ng");
      }
      return;
    }
    var ck = fStock + "_" + fDate;
    var cd = data.charts && data.charts[ck];
    var av = _fAlpha;
    if (av == null) return;
    var osV = Number(fOsVal) || 0;
    if (osV <= 0) return;
    var cutL2 = Infinity;
    var diff = osV - av;
    if (diff < 0) { setFResult("miss"); return; }
    if (diff >= cutL2) { setFResult("ng"); return; }

    if (fOsConfVal === "") return;
    var confSigned = fOsConfSign === "+" ? (Number(fOsConfVal) || 0) : fOsConfSign === "-" ? -(Number(fOsConfVal) || 0) : (Number(fOsConfVal) || 0);
    if (confSigned < av) { setFResult("ok"); return; }
    if (confSigned === av) { setFResult("draw"); return; }
    setFResult("ng");
  }, [fStock, fDate, data, _fAlpha, _fCutLine, fOsVal, fOsConfSign, fOsConfVal, fOs2High, fOs2HighSign, fOs2Conf, fOs2ConfSign, fOs3High, fOs3HighSign, fOs3Conf, fOs3ConfSign, fCeOn, fTime]);   // 5分足確定足（約定値＝終値）が変わったら再計算 2026-10-17

  
  useEffect(function() {
    // 旧記録（非v2）専用の予定損益チェーン: OS1高値＋想定値幅 → 予定損益。
    // 2026-07-29d v2フォームでは動かさない。v2の予定損益は上のEP足effect（終値撤退方式）が正本で、
    //   ここが後から走ると①OS1高値がラインに触れた記録を旧式 -(高値−α)×100 で上書き（EP=OS1で実際に起きていた）
    //   ②EP=OS2/3の記録はOS1高値<αなので予定損益を0で上書き、と二重に壊していた。
    if (isV2Form) return;
    var ck = fStock + "_" + fDate;
    var cd = data.charts && data.charts[ck];
    var av = _fAlpha;
    var osV = Number(fOsVal) || 0;
    if (av != null && osV > 0 && osV < av) {
      setFPlanSign(null); setFPlan("0"); return;
    }
    var cutL3 = Infinity;   // 2026-11-16 損切り撤去
    if (av != null && osV > 0 && (osV - av) >= cutL3) {
      setFPlanSign("-");
      setFPlan(String(Math.round((osV - av) * 100)));
      return;
    }
    if (fEstWidthVal === "") return;
    if (fEstWidthSign == null) { setFPlanSign(null); setFPlan("0"); return; }
    var w = Number(fEstWidthVal) || 0;
    var planAmt = Math.round(w * 100);
    setFPlanSign(planAmt === 0 ? null : fEstWidthSign);
    setFPlan(String(planAmt));
  }, [fStock, fDate, data, _fAlpha, _fCutLine, fOsVal, fEstWidthSign, fEstWidthVal]);

  
  useEffect(function() {
    var _ck = fStock + "_" + fDate;
    var _cd = data.charts && data.charts[_ck];
    var _av = _fAlpha;
    if (_av == null || fHoldWidthSign == null || fHoldWidthVal === "") return;
    var _hwSigned = fHoldWidthSign === "+" ? Number(fHoldWidthVal) : -Number(fHoldWidthVal);
    var _newOsConf = _av - _hwSigned;
    if (_newOsConf !== fHoldOsConf) setFHoldOsConf(_newOsConf);
  }, [fStock, fDate, data, _fAlpha, fHoldWidthSign, fHoldWidthVal]);

  
  
  
  useEffect(function() {
    // v3(OS1〜5固定欄): H1結果損益はαで解決した役割の足（EPの次）から共通ヘルパーで算出（表と同一基準）。
    if (isV2Form) {
      var _hpV = _snK100(function() { return _elDynHold(_fVSig, _fAlpha, _fCutLine); });   // 保存値は100株のまま 2026-11-20s
      if (_hpV == null) { setFHoldPnlSign(null); setFHoldPnlVal(""); return; }
      setFHoldPnlSign(_hpV === 0 ? null : _hpV > 0 ? "+" : "-");
      setFHoldPnlVal(String(Math.abs(Math.round(_hpV))));
      return;
    }
    var _ck = fStock + "_" + fDate;
    var _cd = data.charts && data.charts[_ck];
    var _av = _fAlpha;

    var _cutLHold = Infinity;   // 2026-11-16 損切り撤去
    if (fResult === "miss") {

      if (!(fHoldHighSign === "-" && fHoldHighVal !== "" && (Number(fHoldHighVal) || 0) >= _av)) {
        setFHoldPnlSign("+"); setFHoldPnlVal("0"); return;
      }
    }
    if (_av != null && fHoldHighSign === "-") {
      var _hhv = Number(fHoldHighVal) || 0;
      var _hhExcess = _hhv - _av;
      if (_hhExcess >= _cutLHold) { setFHoldPnlSign("-"); setFHoldPnlVal(String(Math.round(_hhExcess * 100))); return; }
    }

    if (_av == null || fHoldWidthVal === "") { setFHoldPnlSign(null); setFHoldPnlVal(""); return; }
    var _hw = Number(fHoldWidthVal) || 0;

    if (!fHoldWidthSign && _hw !== 0) { setFHoldPnlSign(null); setFHoldPnlVal(""); return; }
    var _holdAdj = fHoldWidthSign === "+" ? _hw : fHoldWidthSign === "-" ? -_hw : 0;
    var _result = (_av + _holdAdj) * 100;
    setFHoldPnlSign(_result === 0 ? null : (_result > 0 ? "+" : "-"));
    setFHoldPnlVal(String(Math.abs(Math.round(_result))));
  }, [fStock, fDate, data, _fAlpha, _fCutLine, fHoldWidthSign, fHoldWidthVal, fHoldHighSign, fHoldHighVal, fResult,
      fOsVal, fOsConfVal, fOsConfSign, fOs2High, fOs2HighSign, fOs2Conf, fOs2ConfSign, fOs3High, fOs3HighSign, fOs3Conf, fOs3ConfSign,
      fHold2WidthSign, fHold2WidthVal, fHold2HighSign, fHold2HighVal,
      fCeOn, fTime, fNxs]);   // 5分足確定足・次足期待度（損切り持ち続け stopHold）が変わったら再計算 2026-10-17

  
  useEffect(function() {
    // EP損益が損切りの間はH1損益変化を自動計算で上書きしない（stopロックは別effectが担当）。
    if (_fPlanStopNow) return;
    // v2/v3でE未達・×見送り（judge≠ok）→ H1は参考扱い・ノートレードのため損益変化=未達。
    if (isV2Form && fResult === "miss") { setFHoldProfit("miss"); return; }
    // H1期待度×（撤退）→ 損益変化=撤退（結果損益欄は「期待度×のため非表示」）。
    if (fHoldExp === "×") { setFHoldProfit("withdraw"); return; }
    var sHold = fHoldPnlVal !== "" ? (Number(fHoldPnlVal)||0) * (fHoldPnlSign === "-" ? -1 : 1) : 0;
    var sPlan = fPlan !== "" ? (Number(fPlan)||0) * (fPlanSign === "-" ? -1 : 1) : 0;

    if (fResult === "miss") {
      var _h1ReachedA = (_fAlpha != null && fHoldHighSign === "-" && fHoldHighVal !== "" && (Number(fHoldHighVal) || 0) >= _fAlpha);
      if (!_h1ReachedA) { setFHoldProfit("miss"); return; }   // 想定もH1も未達 → 未達
      if (fHoldPnlVal === "") { setFHoldProfit("none"); return; }
      if (sHold > 0) setFHoldProfit("yes");
      else if (sHold < 0) setFHoldProfit("no");
      else setFHoldProfit("none");
      return;
    }
    if (fResult === "draw") {
      if (fHoldPnlVal === "") { setFHoldProfit(null); return; }
      if (sHold > 0) setFHoldProfit("yes");
      else if (sHold < 0) setFHoldProfit("no");
      else setFHoldProfit("none");
      return;
    }
    if (sPlan === 0) { setFHoldProfit(fHoldPnlVal === "" ? null : sHold > 0 ? "yes" : sHold < 0 ? "no" : "none"); return; }

    if (sHold === 0) {
      if (fHoldPnlVal === "") { setFHoldProfit(null); return; }
      if (sPlan < 0) setFHoldProfit("yes");
      else if (sPlan > 0) setFHoldProfit("mid");
      else setFHoldProfit("none");
      return;
    }
    if (sPlan > 0 && sHold > 0) {
      if (sHold > sPlan) setFHoldProfit("yes");
      else if (sHold < sPlan) setFHoldProfit("mid");
      else setFHoldProfit("none");
    } else if (sPlan < 0 && sHold < 0) {
      setFHoldProfit("no");
    } else if (sPlan > 0 && sHold < 0) {
      setFHoldProfit("no");
    } else if (sPlan < 0 && sHold > 0) {
      setFHoldProfit("yes");
    }
  }, [fResult, fPlan, fPlanSign, fHoldPnlVal, fHoldPnlSign, fOsVal, _fAlpha, _fCutLine, fHoldHighSign, fHoldHighVal, fHoldExp, _fPlanStopNow]);   // _fPlanStopNow: 本体で使うのに未登録だった 2026-10-17

  // === Hold2(H2) 自動計算（H1と同一ロジック） ===
  useEffect(function() {
    var _av = _fAlpha;
    if (_av == null || fHold2WidthSign == null || fHold2WidthVal === "") return;
    var _hwSigned = fHold2WidthSign === "+" ? Number(fHold2WidthVal) : -Number(fHold2WidthVal);
    var _newOsConf = _av - _hwSigned;
    if (_newOsConf !== fHold2OsConf) setFHold2OsConf(_newOsConf);
  }, [fStock, fDate, data, _fAlpha, fHold2WidthSign, fHold2WidthVal]);

  useEffect(function() {
    // v3(OS1〜5固定欄): H2結果損益はαで解決した役割の足（EPの2本後）から共通ヘルパーで算出（損切りルール非適用条件等も表と同一）。
    if (isV2Form) {
      var _hp2V = _snK100(function() { return _elDynHold2(_fVSig, _fAlpha, _fCutLine); });   // 保存値は100株のまま 2026-11-20s
      if (_hp2V == null) { setFHold2PnlSign(null); setFHold2PnlVal(""); return; }
      setFHold2PnlSign(_hp2V === 0 ? null : _hp2V > 0 ? "+" : "-");
      setFHold2PnlVal(String(Math.abs(Math.round(_hp2V))));
      return;
    }
    var _ck = fStock + "_" + fDate;
    var _cd = data.charts && data.charts[_ck];
    var _av = _fAlpha;
    var _cutLHold = Infinity;   // 2026-11-16 損切り撤去
    if (fResult === "miss") {
      // H1の高値がα到達（H1でエントリー成立）なら、H2は自身がα未達でもmiss扱いせず結果を算出。
      var _h1ReachedA = (_av != null && fHoldHighSign === "-" && fHoldHighVal !== "" && (Number(fHoldHighVal) || 0) >= _av);
      var _h2ReachedA = (fHold2HighSign === "-" && fHold2HighVal !== "" && (Number(fHold2HighVal) || 0) >= _av);
      if (!_h1ReachedA && !_h2ReachedA) {
        setFHold2PnlSign("+"); setFHold2PnlVal("0"); return;
      }
    }
    // EP損益またはH1で既に損切りの場合、H2には損切りルールを適用しない（値幅から算出し、損益変化はH1損益との純粋比較で選ばせる）。それ以外はH2にも損切りルール適用。
    var _osV2 = Number(fOsVal) || 0;
    var _planStop2 = (_av != null && _osV2 > 0 && (_osV2 - _av) >= _cutLHold);
    var _h1Stop2 = (_av != null && fHoldHighSign === "-" && fHoldHighVal !== "" && ((Number(fHoldHighVal) || 0) - _av) >= _cutLHold);
    if (!_planStop2 && !_h1Stop2 && _av != null && fHold2HighSign === "-") {
      var _hhv = Number(fHold2HighVal) || 0;
      var _hhExcess = _hhv - _av;
      if (_hhExcess >= _cutLHold) { setFHold2PnlSign("-"); setFHold2PnlVal(String(Math.round(_hhExcess * 100))); return; }
    }
    if (_av == null || fHold2WidthVal === "") { setFHold2PnlSign(null); setFHold2PnlVal(""); return; }
    var _hw = Number(fHold2WidthVal) || 0;
    if (!fHold2WidthSign && _hw !== 0) { setFHold2PnlSign(null); setFHold2PnlVal(""); return; }
    var _holdAdj = fHold2WidthSign === "+" ? _hw : fHold2WidthSign === "-" ? -_hw : 0;
    var _result = (_av + _holdAdj) * 100;
    setFHold2PnlSign(_result === 0 ? null : (_result > 0 ? "+" : "-"));
    setFHold2PnlVal(String(Math.abs(Math.round(_result))));
  }, [fStock, fDate, data, _fAlpha, _fCutLine, fHold2WidthSign, fHold2WidthVal, fHold2HighSign, fHold2HighVal, fResult, fOsVal, fHoldHighSign, fHoldHighVal,
      fOsConfVal, fOsConfSign, fOs2High, fOs2HighSign, fOs2Conf, fOs2ConfSign, fOs3High, fOs3HighSign, fOs3Conf, fOs3ConfSign, fHoldWidthSign, fHoldWidthVal,
      fCeOn, fTime, fNxs]);   // 同上 2026-10-17

  useEffect(function() {
    // EP損益 or H1の結果損益が損切りの間は損益変化も「損切り済(stop)」を自動選択。
    var _h2psStop = _fPlanStopNow;  // EP足基準の損切り判定（EP=OS2/3でも正しく判定）
    var _h2h1Stop = _fH1StopNow;    // H1=役割の足（EPの次）基準
    if (_h2psStop || _h2h1Stop) { setFHold2Profit("stop"); return; }
    // v2/v3でE未達・×見送り（judge≠ok）→ H2も参考扱い・ノートレードのため損益変化=未達。
    if (isV2Form && fResult === "miss") { setFHold2Profit("miss"); return; }
    // H2期待度×（撤退）→ 損益変化=撤退（結果損益欄は「期待度×のため非表示」）。
    if (fHold2Exp === "×") { setFHold2Profit("withdraw"); return; }
    var _h1RA2 = (_fAlpha != null && fHoldHighSign === "-" && fHoldHighVal !== "" && (Number(fHoldHighVal) || 0) >= _fAlpha);
    if (fResult === "miss" && !_h1RA2) { setFHold2Profit("miss"); return; }  // H1までE基準未達（想定+H1未達）→ 未達
    // H2の損益変化は「H1の結果損益」との比較。
    if (fHold2PnlVal === "") { setFHold2Profit(null); return; }
    var sHold = (Number(fHold2PnlVal)||0) * (fHold2PnlSign === "-" ? -1 : 1);
    var sBase = fHoldPnlVal !== "" ? (Number(fHoldPnlVal)||0) * (fHoldPnlSign === "-" ? -1 : 1) : 0;
    if (sBase === 0) {
      if (sHold > 0) setFHold2Profit("yes");
      else if (sHold < 0) setFHold2Profit("no");
      else setFHold2Profit("none");
      return;
    }
    if (sHold === 0) {
      setFHold2Profit(sBase < 0 ? "yes" : sBase > 0 ? "mid" : "none");
      return;
    }
    if (sBase > 0 && sHold > 0) {
      if (sHold > sBase) setFHold2Profit("yes");
      else if (sHold < sBase) setFHold2Profit("mid");
      else setFHold2Profit("none");
    } else if (sBase < 0 && sHold < 0) {
      setFHold2Profit("no");
    } else if (sBase > 0 && sHold < 0) {
      setFHold2Profit("no");
    } else if (sBase < 0 && sHold > 0) {
      setFHold2Profit("yes");
    }
  }, [fHoldPnlVal, fHoldPnlSign, fHold2PnlVal, fHold2PnlSign, fOsVal, fResult, fHoldHighSign, fHoldHighVal, fHold2HighSign, fHold2HighVal, _fAlpha, _fCutLine, _fPlanStopNow, fHold2Exp, _fH1StopNow]);   // _fH1StopNow: 本体で使うのに未登録だった 2026-10-17

  // 期待度（H1/H2）の「損切り済」自動選択は廃止し手動選択に変更（表側の「損切」表示はライブα計算で従来どおり）。

  // EP損益が損切りの間は損益変化(fHoldProfit)も「損切り済(stop)」を自動選択（その後ユーザーは変更可）。
  var _hpStopAutoRef = useRef(false);
  useEffect(function() {
    var _h1PlanStop = _fPlanStopNow;  // EP足基準の損切り判定
    if (_h1PlanStop) {
      if (!_hpStopAutoRef.current) { _hpStopAutoRef.current = true; setFHoldProfit("stop"); }
    } else if (_hpStopAutoRef.current) {
      _hpStopAutoRef.current = false;
      setFHoldProfit(function(prev) { return prev === "stop" ? null : prev; });
    }
  }, [fOsVal, _fAlpha, _fCutLine, _fPlanStopNow]);

  // 次足期待度の自動整合 2026-07-06（旧: os1×→os2×・H1×→H2×・H1△→H2○不可・△確信度→H1○不可 を足固定に一般化・変更なしなら同一参照を返して再レンダー無し）:
  //  ①×連鎖: 足iが×（降りる）なら次スロットも×。ただしEP境界（待ち足×→EP足スロット）は跨がない＝×見送り(E×)でもH判断は参考記録として残せる（_epAsTraded分析用）。
  //  ②△継承（EP以降）: 前の足が△なら次スロットの○は△へ＝合計の（）内カスケードと一致。
  //  ③△確信度エントリー: EPより前に△があればEP足スロットの○は△へ。
  //  ④損切り済（旧データ由来の値・新UIにボタンは無い）が待ち足側に来たら×へ正規化（保有文脈専用の値のため）。
  useEffect(function() {
    var _ei = _epFormState ? _epFormState.epIdx : -1;
    setFNxs(function(prev) {
      var n = prev.slice(), ch = false;
      for (var w = 0; w < 3; w++) { if (_ei >= 0 && w < _ei && n[w] === "損切り済") { n[w] = "×"; ch = true; } }   // _ei<0（α未入力/未達）では触らない＝旧データの損切り済を温存
      for (var i = 0; i < 3; i++) {
        var crossEp = (_ei >= 0 && (i + 1) === _ei);
        if (n[i] === "×" && !crossEp && n[i + 1] !== "×") { n[i + 1] = "×"; ch = true; }
        if (_ei >= 0 && i >= _ei && n[i] === "△" && n[i + 1] === "○") { n[i + 1] = "△"; ch = true; }
      }
      if (_ei >= 0) {
        var tri = false;
        for (var j = 0; j < _ei; j++) { if (n[j] === "△") tri = true; }
        if (tri && n[_ei] === "○") { n[_ei] = "△"; ch = true; }
      }
      return ch ? n : prev;
    });
  }, [fNxs, _epFormState ? _epFormState.epIdx : -1]);


  var itemCandidates = _elGetItemCandidates(data, fDate, fStock);

  var handleSave = function(_hConfirmed) {

    _fiFlushAll();
    // EP起算方式: 入力漏れ（メモ欄除く）があれば保存不可。必須セットは現在の採用αで動的に決まる。
    if (isV2Form && _epFormState) {
      var _vm = [];
      var _ef = _epFormState;
      if (fTags.length === 0 && !fIsCustom) _vm.push("シグナル");
      if (_fCloseSig && fThru !== true && fKakudo && _SN_CLOSE_KD.indexOf(fKakudo) < 0) _vm.push("エントリー確度（" + _SN_CLOSE_SIG + "は C・D だけ）");   // 2026-11-25
      if (_ef.alpha == null || isNaN(_ef.alpha)) _vm.push("合計α値");
      if (_vapMode && fVap === "") _vm.push("VAP値");   // （続き）
      if (_vapMode && (fLevelPrice === "" || isNaN(parseFloat(fLevelPrice)))) _vm.push("基準ライン（最終EP＝基準ライン＋VAP値）");   // 予定EPが出せない記録を作らない 2026-10-08（ユーザー指示「EPも必須」）
      if (!fTime) _vm.push("時間");
      if (_ef.o1 == null) _vm.push("OS1高値");
      if (fOsConfVal === "") _vm.push("OS1確定値");
      if (_ef.epIdx !== 0 && _ef.o1 != null && _ef.alpha != null) {
        if (!fNxs[0] && !(_ef.nx && _ef.ceBar === 0)) _vm.push("OS1の次足期待度");   // 確定を待った足の次足期待度は不要（次の足の始値で入る）2026-11-30
        if (_ef.o2 == null) _vm.push("OS2高値");
        if (fOs2Conf === "") _vm.push("OS2確定値");
        if (_ef.epIdx !== 1 && _ef.o2 != null) {
          if (!fNxs[1] && !(_ef.nx && _ef.ceBar === 1)) _vm.push("OS2の次足期待度");
          if (_ef.o3 == null) _vm.push("OS3高値");
          if (fOs3Conf === "") _vm.push("OS3確定値");
        }
      }
      // H1/H2はEPの次・その次の足（EP=OS1→OS2/OS3・EP=OS2→OS3/OS4・EP=OS3→OS4/OS5）。
      // 部分入力は必須エラー。該当2本が全欄未入力（期待度含む）は確認のうえ未入力のまま保存可
      // （採用α変更でE未達→成立に変わった既存記録の救済。表ではH損益ー表示・集計から除外され破綻しない。
      //   原則は「αの検証はαシミュ（非保存）で行い、採用αは当時の値を保持する」運用）。
      var _fBarsV = [
        { h: fOsVal, c: fOsConfVal, name: "OS1" },
        { h: fOs2High, c: fOs2Conf, name: "OS2" },
        { h: fOs3High, c: fOs3Conf, name: "OS3" },
        { h: fHoldHighVal, c: fHoldWidthVal, name: "OS4" },
        { h: fHold2HighVal, c: fHold2WidthVal, name: "OS5" }
      ];
      var _hb1 = _ef.epIdx >= 0 ? (_fBarsV[_ef.epIdx + 1] || null) : null;
      var _hb2 = _ef.epIdx >= 0 ? (_fBarsV[_ef.epIdx + 2] || null) : null;
      var _hEmpty = (!_hb1 || (_hb1.h === "" && _hb1.c === "")) && (!_hb2 || (_hb2.h === "" && _hb2.c === "")) && !fHoldExp && !fHold2Exp;
      if (_ef.epIdx >= 0 && !_hEmpty) {
        if (_hb1) {
          if (_hb1.h === "") _vm.push("H1高値（" + _hb1.name + "）");
          if (_hb1.c === "") _vm.push("H1確定値（" + _hb1.name + "）");
        }
        if (!fHoldExp) _vm.push("次足期待度（" + (_fBarsV[_ef.epIdx] ? _fBarsV[_ef.epIdx].name : "EP足") + "・H1保有）");
        if (_hb2) {
          if (_hb2.h === "") _vm.push("H2高値（" + _hb2.name + "）");
          if (_hb2.c === "") _vm.push("H2確定値（" + _hb2.name + "）");
        }
        if (!fHold2Exp) _vm.push("次足期待度（" + (_fBarsV[_ef.epIdx + 1] ? _fBarsV[_ef.epIdx + 1].name : "H1足") + "・H2保有）");
      }
      if (fEntered && fReal === "") _vm.push("実現損益");
      // 見送りの理由は必須。条件は _skipMemoReq（新規／選定外でない／EP到達）＝単一源なのでここには書かない（定義の側を読むこと）。
      // 埋まっていない記録は記録一覧の「見送り理由 未記入」バッジで拾える。
      // 2026-08-18 2段構成化にともない、必須の対象は**①選択肢**（②詳細の文章は任意）。
      //   よくある理由は選択肢をタップするだけで済ませ、特殊な回だけ詳細を書く運用にするため。
      //   選択肢に無い理由のときは、その場で「＋追加」して選べる（UI側）。
      if (!isEdit && !fEntPicked) _vm.push("実エントリー（あり／見送り／見逃し／スルー／要審議）");   // 2026-11-29e 新規は必須
      if (_skipMemoReq && _fSkipOn && (fSkipReasons || []).filter(Boolean).length === 0) _vm.push(_fMw + "の理由（選択肢）");
      if (!isEdit && fThru === true && (fThruReasons || []).filter(Boolean).length === 0) _vm.push("スルーの理由（選択肢）");   // 新規のスルーは必須 2026-10-17
      if (!isEdit && !fKakudo && fThru !== true) _vm.push("エントリー確度（A〜E）");
      if (!isEdit) fTags.forEach(function(t) { if (!(fSigTf || {})[t]) _vm.push("シグナルの分足（" + t + "）"); });   // 新規は必須 2026-11-22   // 新規のみ必須（スルーは除く）2026-11-20
      if (!isEdit && fCeOn && (fCeReasons || []).filter(Boolean).length === 0) _vm.push((fKakudo === "B" || fKakudo === "C" || fKakudo === "D" || fKakudo === "F") ? fKakudo + "にした理由（選択肢）" : "確定待ちの理由（選択肢）");
      if (!isEdit && fCeOn && _fCeRList().some(function(r) { return !fCeRTf[r]; })) _vm.push(((fKakudo === "B" || fKakudo === "C" || fKakudo === "D" || fKakudo === "F") ? fKakudo + "にした理由" : "確定待ちの理由") + "ごとの分足");   // 新規のみ必須（理由と同じ・ユーザー決定）2026-10-31
      // 直上VAP 2026-10-28（ユーザー決定）: 確定待ちを付けたら新規・編集とも必須／計算に水準線値が要る／VAPより上の株価であること。
      if (fCeOn && fCeTopOn && (fCeTopPx === "" || isNaN(Number(fCeTopPx)))) _vm.push("直上VAP（株価）");
      if (fKakudo === "D" && fThru !== true && !_fCe2OffOk) _vm.push(_fCe2Top ? "EP②（直上VAP②）" : "EP②（EP①より何円上か）");   // 確度Dは必須（スルーは除く）2026-11-22b
      else if (fCeOn && (fLevelPrice === "" || isNaN(Number(fLevelPrice)))) _vm.push(fCeTopOn ? "基準ライン（直上VAPの計算に使います）" : "基準ライン");   // 新規の確定待ちは必須 2026-10-19（2026-10-21 未達でもチェックしたら必須＝ユーザー決定）
      if (!isEdit && fReview === true && (fReviewReasons || []).filter(Boolean).length === 0) _vm.push("要審議の理由（選択肢）");   // 新規の要審議も必須 2026-10-17
      // ①基準ライン・②起点は必須 2026-10-29（新規・編集とも・ユーザー決定）。選んだシグナルごとに1つ以上。②の名前はシグナルごとの表示名。
      // 2026-10-29h 1分足・5分足の両方の段で必須（ユーザー決定）。
      fTags.forEach(function(_t) { var _sb = fSigDetail && fSigDetail[_t]; if (!isEdit && _elBShared(custom, _t)) ((_sb && _sb.b) || []).filter(Boolean).forEach(function(_ln) { if (!(_bTfMapOf(_t))[_ln]) _vm.push("①基準ラインの分足（" + _ln + "・" + _t + "）"); });   // 線ごとの分足・新規は必須 2026-11-20h   // 指標線底抜け 2026-10-29m
        if (!isEdit && _elSigSecs(data, _t).some(function(_sc) { return _sc.key === _elKitenKey(custom, _t); })) _EL_TFS.forEach(function(tf) {   // 起点の足の時刻（無しなら株価も）新規は必須 2026-11-05
          var _ka = ((fKitenAt || {})[_t] || {})[tf] || {};
          if (!_snlTm(_ka.t)) _vm.push("起点の足（" + tf + "分・" + _t + "）");
          if (_kitenHasNone(_t, tf) && (_ka.p === "" || _ka.p == null || isNaN(Number(_ka.p)))) _vm.push("起点の株価（" + tf + "分・" + _t + "）");
        });
        _elSigSecs(data, _t).forEach(function(_sc) { if (!_sc.req) return; ((_sc.key === "b" && _elBShared(custom, _t)) ? [""] : _EL_TFS).forEach(function(tf) { var _a = _sb && _sb[_sc.key + tf]; if (!(Array.isArray(_a) && _a.length)) _vm.push(_sc.num + _sc.name + "（" + (tf ? tf + "分・" : "") + _t + "）"); }); }); });
      if (_vm.length) { window._snAlert("未入力の項目があります。\n項目：" + _vm.join("、")); return; }
      if (fCeOn && fCeTopOn && _fCeTopRel != null && _fAlpha != null && !(_fCeTopRel > _fAlpha)) {
        window._snAlert("直上VAPは、VAPの株価（基準ライン＋VAP値＝" + (Math.round((Number(fLevelPrice) + _fAlpha) * 100) / 100) + "円）より上の株価を入れてください。");
        return;
      }
      if (_ef.epIdx >= 0 && _hEmpty && _hConfirmed !== true) {
        window._snConfirm("H1/H2が未入力のままです。このまま保存しますか？\n（表ではー表示・H損益は集計から除外されます）").then(function(_ok){ if(_ok) handleSave(true); });
        return;
      }
    }
    if (_savingRef.current) return;
    _savingRef.current = true;
    var _ntf = function(t) { return (typeof t === "string") ? t.normalize("NFC").trim() : t; };   // 保存tagはNFC+trim正規化＝空白/全半角/合成文字差でシグナルが記録帳で別グループに割れる/改名がスルーされるのを防ぐ 2026-07-10
    var sig = {
      id: isEdit ? initSig.id : _sigId(),
      stopHold: isEdit ? ((initSig.stopHold === true || _stopAutoIdx >= 0) ? true : undefined) : true,   // 損切りライン接触でも次足期待度○なら持ち続ける（新規記録のみ・既存は従来通り）
      tag: fTags.length > 0 ? _ntf(fTags[0]) : (fIsCustom ? "__custom__" : ""),
      tags: fTags.map(_ntf),
      sigDetail: (function() {
        var _o = {}, _any = false;
        // 分足オーバーライドは「分足欄と異なる」場合だけ number配列で保存＝一致/未設定は分足欄に追従（キー無し）2026-07-09。
        var _mbNow = (fMinBars || []).slice().sort();
        var _barDiff = function(_arr) { if (!_arr || !_arr.length) return null; var _a = _arr.slice().sort(); var _same = _a.length === _mbNow.length && _a.every(function(_x, _i) { return _x === _mbNow[_i]; }); return _same ? null : _a.map(Number); };
        fTags.forEach(function(_t) {
          var _s = (fSigDetail && fSigDetail[_t]) || null;
          var _e = {}, _has = false;
          // 2026-10-29h 分足ごとの段を tf に保存。b/bs/k/ks/p/f は両分足の合併（旧端末・合併の読み手用）。分足の個別指定(bBar等)は書かない。
          if (_s && _secAny(_s)) {
            var _tfO = {};
            _EL_TFS.forEach(function(tf) { var x = {}; ["b", "k", "p", "f"].forEach(function(sk) { if (sk === "b" && _elBShared(custom, _t)) return; var a = (_s[sk + tf] || []).filter(Boolean); if (a.length) x[sk] = a.slice(); }); if (Object.keys(x).length) _tfO[tf] = x; });
            if (_elBShared(custom, _t)) { var _bm = _bTfMapOf(_t);   // ①は線ごとに選んだ分足へ入れる 2026-11-20h（旧：指標線底抜けだけ共通の1分/5分）
              (_s.b || []).filter(Boolean).forEach(function(_ln) { String(_bm[_ln] || "").split(",").forEach(function(tf) { if (tf !== "1" && tf !== "5") return; var _x = Object.assign({}, _tfO[tf] || {}); _x.b = (_x.b || []).concat([_ln]); _tfO[tf] = _x; }); }); }
            _e.tf = _tfO;
            var _ub = _secUnion(_s, "b"), _uk = _secUnion(_s, "k"), _up = _secUnion(_s, "p"), _uf = _secUnion(_s, "f");
            if (_ub.length) { _e.b = _ub[0]; if (_ub.length >= 2) _e.bs = _ub; }
            if (_uk.length) { _e.k = _uk[0]; if (_uk.length >= 2) _e.ks = _uk; }
            if (_up.length) _e.p = _up;
            if (_uf.length) _e.f = _uf;
            _has = true;
          }
          // 📈 起点の足の時刻・株価／通過ラインを手で直した分足 2026-11-05
          var _ka = (fKitenAt || {})[_t], _kaO = {};
          if (_ka) _EL_TFS.forEach(function(tf) { var a = _ka[tf]; if (!a) return; var tt = _snlTm(a.t) != null ? _snlHm(_snlTm(a.t)) : "", pp = (a.p === "" || a.p == null || isNaN(Number(a.p))) ? null : Number(a.p); if (tt || pp != null) _kaO[tf] = { t: tt || null, p: pp }; });
          if (Object.keys(_kaO).length) { _e.kAt = _kaO; _has = true; }
          var _pm = (fPassMan || {})[_t], _pmO = {}; if (_pm) _EL_TFS.forEach(function(tf) { if (_pm[tf]) _pmO[tf] = true; });
          if (Object.keys(_pmO).length) { _e.pMan = _pmO; _has = true; }
          if (_has) { _o[_ntf(_t)] = _e; _any = true; }
        });
        return _any ? _o : null;
      })(),
      // 📈 シグナル時の指標線の並び（分析用・CA が読めたときだけ作り直す。読めなければ前の値を残す）2026-11-05
      lineSnap: (function() { if (caLine.st !== "ok") return initSig.lineSnap || null; var o = { v: 1, src: caLine.id || null }; _EL_TFS.forEach(function(tf) { var x = _snlSnap(caLine, tf, fTime, fLevelPrice); if (x) o[tf] = x; }); return (o["1"] || o["5"]) ? o : (initSig.lineSnap || null); })(),
      passThrough: fThru === true ? true : null,
      thruMemo: (fThru === true && fThruMemo) ? fThruMemo : null,   // スルーの理由詳細（文章・任意）2026-11-04 入力欄を復活
      thruReasons: (fThru === true && (fThruReasons || []).filter(Boolean).length) ? (fThruReasons || []).filter(Boolean) : null,   // スルーの理由（選択肢）2026-10-17
      review: fReview === true ? true : null,
      reviewMemo: (fReview === true && fReviewMemo) ? fReviewMemo : null,   // 要審議の理由詳細（文章・任意）2026-11-04 入力欄を復活
      reviewReasons: (fReview === true && (fReviewReasons || []).filter(Boolean).length) ? (fReviewReasons || []).filter(Boolean) : null,   // 要審議の理由（選択肢）2026-10-17
      missed: (_fSkipOn && fMissed && !_fSelOutCand) ? true : null,   // 見逃し 2026-11-29e（選定外の銘柄では見逃しは無い 2026-12-02b）
      reviewSkip: (fReview === true && _fSkipOn) ? true : null,   // 見送り＋要審議の併用 2026-10-18（集計・一覧の表示は要審議のまま）
      // 見送り＝あり/スルー/要審議のどれでもない既定状態。他の3つに切り替えたら理由は落とす（thruMemo/reviewMemoと同じ規約）2026-08-12
      skipMemo: (_fSkipOn && fSkipMemo) ? fSkipMemo : null,
      // 見送り理由の選択肢 2026-08-18。見送り以外（あり/スルー/要審議）に切り替えたら null＝skipMemo と同じ扱い。
      // 2026-08-24c 未達の予約タグを派生で足す（_snSkipReasonsWith が単一源）。見送り以外へ切り替えたら従来どおり null。
      skipReasons: (function() { if (!_fSkipOn) return null;
        var _sr = _snSkipReasonsWith(fSkipReasons, _fEpIdxLive < 0); return _sr.length ? _sr : null; })(),
      result: fResult,
      memo: initSig.memo || "", 
      time: fTime || "",
      ceOn: _fCeActive ? !!fCeOn : undefined,   // 確定待ち（旧5分足確定足 2026-10-17→10-19改称・手動のみ）: boolean＝導入後の記録
      ceIdx: (_fCeActive && _fK0 >= 0) ? _fK0 : null,   // チェック欄が指していた足（α値に届いた最初の足・0=OS1）
      legOpen: _fLegOpen || null,   // OS1〜OS5の始値（株価）2026-11-30＝確定待ちは次の足の始値で約定
      kakudo: fKakudo || null, bRatio: _kdSplit(fKakudo) ? _fBR : null, dShares: _kdShares(fKakudo) ? fDShares : null,
      ep2VapAdj: _fEp2SaveAdj, ep2RnAdj: _fEp2SaveRn,   // EP②の補正（分割）2026-11-26
      eqFill: (fEntered === true && fEqFill === false) ? false : null,   // 実エントリーでも同値では約定しなかった 2026-11-26
      ce2Off: _fCe2SaveOff, ce2TopPx: _fCe2SaveTop,   // 2026-11-24 直上VAP②（株価）方式を追加＝どちらか一方だけ保存   // 確度Dの②＝EP①の約定値より〇円上 2026-11-22b（旧 ce2TopPx＝株価は使わない）   // 確度Dの②＝さらに上の直上VAP（株価）2026-11-22   // Dの株数 2026-11-20z   // エントリー確度 A/B/C・Bの①の割合% 2026-11-20
      ceReasons: (fCeOn && (fCeReasons || []).filter(Boolean).length) ? (fCeReasons || []).filter(Boolean) : null,   // 確定待ちの理由（選択肢）2026-10-19
      ceTf: (fCeOn && _fCeTfU()) ? _fCeTfU() : null,   // 確定待ちの理由の分足（2026-11-20b 理由ごとの和）
      ceReasonTf: (fCeOn && _fCeRList().length) ? (function() { var o = {}; _fCeRList().forEach(function(r) { if (fCeRTf[r]) o[r] = fCeRTf[r]; }); return o; })() : null,   // 理由ごとの分足 2026-11-20b
      ceTopPx: (fCeOn && fCeTopOn && fCeTopPx !== "" && !isNaN(Number(fCeTopPx))) ? Number(fCeTopPx) : null,   // 直上VAP（株価）2026-10-28
      isCustomTag: fIsCustom,
      customTagText: fIsCustom ? _ntf(fCustomText) : "",
      rationale: fRationale,
      entered: fEntered,
      tradeType: fTradeType,
      priceIn: fEntered && fPriceIn !== "" ? fPriceIn : null,
      priceOut: fEntered && fPriceOut !== "" ? fPriceOut : null,
      entryOsNo: fEntered && fEntryOsNo != null ? fEntryOsNo : null,
      exitOsNo: fEntered && fExitOsNo != null ? fExitOsNo : null,   // 2026-08-05 撤退足
      entryOsSign: fEntered ? (fEntryOsSign || null) : null,
      entryOsVal: fEntered && fEntryOsVal !== "" ? Number(fEntryOsVal) : null,
      exitOsSign: fEntered ? (fExitOsSign || null) : null,
      exitOsVal: fEntered && fExitOsVal !== "" ? Number(fExitOsVal) : null,
      shares: fEntered && fShares !== "" ? (parseInt(fShares) || null) : null,
      tradeAlpha: fEntered && fTradeAlpha !== "" && !isNaN(Number(fTradeAlpha)) ? Number(fTradeAlpha) : null,
      baseAlphaVal: _vapMode ? _fAlpha : (fBaseAlpha !== "" && !isNaN(Number(fBaseAlpha)) ? Number(fBaseAlpha) : null),
      vapVal: (_vapMode && fVap !== "" && !isNaN(Number(fVap))) ? Number(fVap) : null,
      rnAdj: (_vapMode && fVap !== "" && _fRnAdjEff) ? _fRnAdjEff : null,   // RN補正 2026-11-12（採用VAP＝読み値＋VAP補正＋RN補正）
      vapAdj: (_vapMode && fVap !== "" && fVapAdj && !_fCsNoAdj) ? fVapAdj : null, closeEp: _fCloseSig ? true : null,   // 確定浮き足残り 2026-11-25   // VAP補正（採用VAP＝vapVal＋vapAdj＝alphaVal）2026-10-19
      vapAdjBatch: (_vapMode && fVapAdj && initSig.vapAdjBatch === true && fVapAdj === _vapAdjOf(initSig)) ? true : null,   // 一括反映の印は補正を変えなければ引き継ぐ   // VAP値（8/20以降）。alphaVal にも同値を書く＝下流の計算は無改修
      lineCoexist: fLineCoexist,
      levelPrice: fLevelPrice !== "" && !isNaN(Number(fLevelPrice)) ? Number(fLevelPrice) : null,
      sigTf: (function() { var o = {}, n = 0; fTags.forEach(function(t) { var v = (fSigTf || {})[t]; if (v) { o[t] = v; n++; } }); return n ? o : null; })(),   // シグナルの分足 2026-11-22
      minBar: (function() {
        // 2026-11-22 シグナルの分足（sigTf）があればその和で決める（ユーザー指示）。無い記録（既存）は従来どおり下の自動。
        var _st = {}; fTags.forEach(function(t) { String((fSigTf || {})[t] || "").split(",").forEach(function(tf) { if (tf === "1" || tf === "5") _st[tf] = 1; }); });
        var _stl = _EL_TFS.filter(function(tf) { return _st[tf]; });
        if (_stl.length) return _stl.map(Number).sort(function(_a, _b) { return _a - _b; });
        // 2026-11-11j 分足は詳細から自動: どれかのシグナルで、その分足のタブに詳細（①分足別・②③④）が入っていればその分足。何も無ければ従来の値のまま。
        var _got = {};
        fTags.forEach(function(_t) {
          var _s = (fSigDetail && fSigDetail[_t]) || null;
          _EL_TFS.forEach(function(tf) {
            if (_s && ["b", "k", "p", "f"].some(function(sk) { if (sk === "b" && _elBShared(custom, _t)) return false; return ((_s[sk + tf] || []).filter(Boolean)).length > 0; })) _got[tf] = 1;
          });
          if (_s && _elBShared(custom, _t)) { var _bm2 = _bTfMapOf(_t); (_s.b || []).filter(Boolean).forEach(function(_ln) { String(_bm2[_ln] || "").split(",").forEach(function(tf) { if (tf === "1" || tf === "5") _got[tf] = 1; }); }); }
        });
        var _auto = _EL_TFS.filter(function(tf) { return _got[tf]; });
        var _use = _auto.length ? _auto : (fMinBars || []);
        return _use.length ? _use.map(Number).sort(function(_a, _b) { return _a - _b; }) : null;
      })(),
      specialUsed: (_vapMode || fUkiUsed === "○") ? false : (fAlphaKind === "special"),   // 浮き足〇＝土台α（基本α/応用α）不使用 2026-07-14g
      specialAlpha: (!_vapMode && fUkiUsed !== "○" && fAlphaKind === "special") ? _fSpecialA : null,
      specialReasons: (!_vapMode && fUkiUsed !== "○" && fAlphaKind === "special") ? (function() { var _arr = (fAddReasons || []).slice(); var _o = fOtherOn ? (fAddReasonOther || "").trim() : ""; if (_o) _arr.push(_o); return _arr.length ? _arr : null; })() : null,
      ukiUsed: _vapMode ? false : (_showUki ? (fUkiUsed === "○") : null),
      ukiVal: (!_vapMode && _showUki && fUkiUsed === "○" && fUkiVal !== "" && !isNaN(Number(fUkiVal))) ? Number(fUkiVal) : null,
      ukiPrevBar: (!_vapMode && _showUki && fUkiUsed === "○" && fUkiPrev !== "" && !isNaN(Number(fUkiPrev))) ? Number(fUkiPrev) : null,   // 底抜け前足の価格（内訳・差額計算の復元用）2026-07-21
      ukiPct: (!_vapMode && _showUki && fUkiUsed === "○" && fUkiVal !== "" && !isNaN(Number(fUkiVal))) ? _effUkiPct : null,   // 使った加算率(%)。_elUkiAddが復元に使用 2026-07-12
      ukiSpecial: (!_vapMode && _showUki && fUkiUsed === "○") ? (fUkiSpecial === true) : null,   // 浮き足応用フラグ 2026-07-14g
      ukiReasons: (!_vapMode && _showUki && fUkiUsed === "○" && fUkiSpecial === true) ? (function() { var _a = (fUkiReasons || []).filter(function(x) { return x; }); return _a.length ? _a : null; })() : null,
      rnUsed: _vapMode ? false : fRnUsed === "○",
      rnVal: (!_vapMode && fRnUsed === "○" && fRnVal !== "" && !isNaN(Number(fRnVal))) ? Number(fRnVal) : null,
      rnAuto: fRnAuto,   // 2026-07-20b RN加算自動判定が有効か（false=手動で上書き済み）。編集で開き直したときに自動が勝手に上書きしないための印

      alphaVal: !isNaN(_fAlpha) ? _fAlpha : null,
      alphaMemo: fAlphaMemo || null,
      // 仮シグナルは算入フラグを強制する 2026-09-22: 合計(金額)からは外し、分析母数には残す。
      // 新しい除外チャネルを作らず既存の2フラグに乗せているので、金額を見る全ビューと
      // 時間かぶりの母数(_elInclTotal/_elInclTotalAmt由来)が無改修で追従する＝枠も占有しない。
      includeInTotal: _fIsProv ? false : fIncl,
      includeInData: _fIsProv ? true : fInclData,   // データ算入（合計算入と分離 2026-07-22f）
      kiki: fKiki.length ? fKiki.slice() : undefined,   // 🛡 危機一髪の種類（手で選ぶ・複数可）2026-11-29b
      provisional: _fIsProv ? true : null,          // 表示（緑の「仮」バッジ）と昇格時の対象特定用。算入判定そのものには使わない
      plannedPnl: fPlan !== "" ? Number(fPlan) : null,
      plannedPnlSign: fPlanSign,
      maxPnl: fMax !== "" ? Number(fMax) : null,
      maxPnlSign: fMaxSign,
      difficulty: fDifficulty || null,
      tpDifficulty: fTpDifficulty || null,
      osVal: fOsVal !== "" ? (isNaN(Number(_toHankaku(fOsVal))) ? null : Number(_toHankaku(fOsVal))) : null,
      osConfSign: fOsConfSign || null,
      osConfVal: fOsConfVal !== "" ? (isNaN(Number(_toHankaku(fOsConfVal))) ? null : Number(_toHankaku(fOsConfVal))) : null,
      holdProfit: fHoldProfit || null,
      holdOsConf: fHoldOsConf,
      holdWidthSign: fHoldWidthSign || null,
      holdWidth: fHoldWidthVal !== "" ? Number(fHoldWidthVal) : null,
      holdPnl: fHoldPnlVal !== "" ? Number(fHoldPnlVal) : null,
      holdPnlSign: fHoldPnlSign || null,
      holdHighVal: fHoldHighVal !== "" ? Number(fHoldHighVal) : null,
      holdHighSign: fHoldHighSign || null,
      holdExp: fHoldExp || null,
      hold2Exp: fHold2Exp || null,
      hold2Profit: fHold2Profit || null,
      hold2OsConf: fHold2OsConf,
      hold2WidthSign: fHold2WidthSign || null,
      hold2Width: fHold2WidthVal !== "" ? Number(fHold2WidthVal) : null,
      hold2Pnl: fHold2PnlVal !== "" ? Number(fHold2PnlVal) : null,
      hold2PnlSign: fHold2PnlSign || null,
      hold2HighVal: fHold2HighVal !== "" ? Number(fHold2HighVal) : null,
      hold2HighSign: fHold2HighSign || null,
      holdMemo: fHoldMemo || null,
      hold2Memo: fHold2Memo || null,
      realizedPnl: fEntered && fReal !== "" ? Number(fReal) : null,
      realizedPnlSign: fRealSign,
      profitGrade: null,
      reflection: fReflection
    };
    if (isV2Form) {
      // OS1〜5固定欄（scheme:3）: OS2/OS3は常に2・3本目として保存（4・5本目=hold*/hold2*は共通部で保存済み）。
      // 到達期待はEP前の待ち足の判断のみ保存（EP=OS1→os1Exp不要・EP=OS1/2→os2Exp不要）。
      var _efS = _epFormState || { epIdx: -1 };
      var _useOs2 = _efS.epIdx !== 0;
      var _useOs3 = _useOs2 && _efS.epIdx !== 1;
      sig.scheme = 3;
      sig.result = null;  // 結果はEP足から自動導出
      sig.os1Exp = _useOs2 ? (fOs1Exp || null) : null;
      sig.os2High = fOs2High !== "" ? Number(fOs2High) : null;
      sig.os2HighSign = fOs2High !== "" ? (fOs2HighSign || "+") : null;
      sig.os2Conf = fOs2Conf !== "" ? Number(fOs2Conf) : null;
      sig.os2ConfSign = fOs2Conf !== "" ? (fOs2ConfSign || null) : null;
      sig.os2Exp = _useOs3 ? (fOs2Exp || null) : null;
      sig.os3High = fOs3High !== "" ? Number(fOs3High) : null;
      sig.os3HighSign = fOs3High !== "" ? (fOs3HighSign || "+") : null;
      sig.os3Conf = fOs3Conf !== "" ? Number(fOs3Conf) : null;
      sig.os3ConfSign = fOs3Conf !== "" ? (fOs3ConfSign || null) : null;
      sig.os3Exp = null;  // 廃止 2026-07-06: 次足期待度への統一でEP=OS3のOS3スロット=保有判断（holdExpへ導出済み）。旧記録のos3Expは残っていても読み取りで使われないだけ（無害）。
      // 次足期待度（正本・足固定 index0..3=OS1..OS4）2026-07-06: レガシー（os1/2Exp・holdExp/hold2Exp）は上で現在EP位置から導出済み＝下流・旧版と互換。OS5に次足は無い。
      sig.nextExp1 = fNxs[0] || null;
      sig.nextExp2 = fNxs[1] || null;
      sig.nextExp3 = fNxs[2] || null;
      sig.nextExp4 = fNxs[3] || null;
    }

    if (isEdit && (initial.stock !== fStock || initial.date !== fDate)) {
      _elDeleteSignal(save, initial.stock, initial.date, initSig.id);
      _elSaveSignal(save, fStock, fDate, sig, true);
    } else {
      _elSaveSignal(save, fStock, fDate, sig, !isEdit);
    }
    if (fCollSel && _fCollPv) {   // ⏱ 時間被りで選んだ記録を合計に（保存後のグループで選抜を書き込む）2026-11-26
      var _cpk = fCollSel === "__me__" ? _elCollKey(fStock, fDate, sig) : fCollSel;
      save(function(prev) { return _elCollApplyPick(prev, _cpk); });
    }
    onClose();
  };

  
  var _estWidthIsOsLow = (function() {
    var ck = fStock + "_" + fDate;
    var cd = data.charts && data.charts[ck];
    var av = _fAlpha;
    if (av == null) return false;
    var osV = Number(fOsVal) || 0;
    return osV >= 0 && osV < av;
  })();

  var I = {
    padding: "9px 10px",
    border: "1px solid #ccc",
    borderRadius: 6,
    fontSize: 13,
    outline: "none",
    background: "#fff",
    width: "100%",
    boxSizing: "border-box"
  };
  var L = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#666", fontWeight: 600 };
  var SH_ = { fontSize: 11, color: "#999", fontWeight: 700, letterSpacing: 1, marginTop: 14, marginBottom: 6, textTransform: "uppercase" };

  // 2026-11-20b VAP値の欄（VAP値・補正・RN補正・→予定EP・VAP分析）とVAPメモは、VAPの日（8/20以降）は OS欄のエントリー確度の下へ（Bは①の中）＝ユーザー要望。
  var _vapInOs = _vapMode && isV2Form;
  function _vapParts() { var _k = (function() {
        var _setVP = function(val) { var _v = _toHankakuNum(val); if (_v === "") { setFVap(""); return; } var n = Number(_v); if (isNaN(n)) return; if (n > 999) n = 999; if (n < 0) n = 0; setFVap(String(n)); };
        var _stepVP = function(delta) { setFVap(function(prev) { var base = (prev !== "" && !isNaN(Number(prev))) ? Number(prev) : 0; var n = base + delta; if (n > 999) n = 999; if (n < 0) n = 0; return String(n); }); };
        var _lvP = parseFloat(fLevelPrice);
        var _epTxt = (fLevelPrice === "" || isNaN(_lvP) || fVap === "") ? "\u2014" : String(Math.round((_lvP + _fVapA) * 100) / 100);   // 予定EP＝水準線＋採用VAP（読み値＋補正）
        var _kids = [
          React.createElement("div", { style: { display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 7px", borderRadius: 6, background: "#F5F3FF", border: "1px solid #DDD6FE", fontSize: 11 } },
            React.createElement("span", { style: { color: "#555", fontWeight: 600 } }, "VAP\u5024"),
            React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #DDD6FE", borderRadius: 4, overflow: "hidden" } },
              React.createElement("input", { type: "text", inputMode: "numeric", value: fVap, onChange: function(e) { _setVP(e.target.value); }, placeholder: "\u30FC",
                style: { padding: "1px 5px", fontSize: 12, fontWeight: 800, color: "#4C1D95", border: "none", outline: "none", background: "#fff", width: 46, textAlign: "right", boxSizing: "border-box" } }),
              _stepBtn(function() { _stepVP(1); }, function() { _stepVP(-1); })),
            React.createElement("span", { style: { fontSize: 12, color: "#64748B" } }, "\u5186"),
            (isEdit && fVap === "") ? React.createElement("span", { title: "8/20\u4ee5\u964d\u306e\u8a18\u9332\u3067VAP\u5024\u304c\u672a\u5165\u529b\u3002\u5165\u308c\u76f4\u3059\u307e\u3067\u8a18\u9332\u5e33\u306e\u5206\u6790\u5bfe\u8c61\u5916\u3067\u3059", style: { fontSize: 9.5, fontWeight: 700, color: "#B45309", background: "#FFFBEB", border: "1px solid #FCD34D", borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" } }, "VAP\u672a\u8a2d\u5b9a") : null),
          // VAP補正 2026-10-19: 読んだVAP値に足す補正（設定 custom.vapAdj が新規の初期値）。採用VAP＝読み値＋補正＝予定EPの計算に使う。
          React.createElement("div", { title: "読んだVAP値に足す補正（円）。採用VAP＝読み値＋補正。初期値は設定のVAP補正。この記録だけ変えることもできます", style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 6, background: fVapAdj ? "#FFFBEB" : "#F8FAFC", border: "1px solid " + (fVapAdj ? "#FCD34D" : "#E2E8F0"), fontSize: 11 } },
            React.createElement("span", { style: { color: "#92400E", fontWeight: 700 } }, "補正"),
            React.createElement("button", { type: "button", onClick: function() { setFVapAdj((fVapAdj || 0) - 1); }, style: { padding: "0 6px", fontSize: 12, fontWeight: 800, border: "1px solid #FCD34D", background: "#fff", color: "#92400E", borderRadius: 4, cursor: "pointer" } }, "−"),
            React.createElement("b", { style: { minWidth: 30, textAlign: "center", color: fVapAdj ? "#B45309" : "#94A3B8" } }, (fVapAdj > 0 ? "+" : "") + (fVapAdj || 0) + "円"),
            React.createElement("button", { type: "button", onClick: function() { setFVapAdj((fVapAdj || 0) + 1); }, style: { padding: "0 6px", fontSize: 12, fontWeight: 800, border: "1px solid #FCD34D", background: "#fff", color: "#92400E", borderRadius: 4, cursor: "pointer" } }, "＋"),
            fVap !== "" ? React.createElement("span", { style: { color: "#4C1D95", fontWeight: 700, whiteSpace: "nowrap" } }, "→ 採用VAP " + _fVapA + "円") : null,
            _fVapEx ? React.createElement("span", { style: { fontSize: 9.5, color: "#92400E", whiteSpace: "nowrap" } }, "（基準ラインが大RN・中RN・VAP0のためマイナス補正なし）") : null),
          // RN補正 2026-11-12: RN補正を足す前のEPがちょうどRN（…50／…00／…000円）なら表示。新規は設定値を自動で足す（外す・±・自動に戻す）。
          (_fRnTier || _fRnAdjEff) ? React.createElement("div", { title: "EP（水準線＋採用VAP）がちょうどRNのときに足す補正（円）。新規は設定（記録帳 💰損益 → 🔢 RN補正）の値が自動で入ります", style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 6, background: "#EFF6FF", border: "1px solid #BFDBFE", fontSize: 11 } },
            React.createElement("span", { style: { color: "#1D4ED8", fontWeight: 800 } }, "RN補正" + (_fRnTier ? "（" + _rnTierLabel(_fRnTier) + "）" : "")),
            React.createElement("button", { type: "button", onClick: function() { setFRnAdj(_fRnAdjEff - 1); }, style: { padding: "0 6px", fontSize: 12, fontWeight: 800, border: "1px solid #BFDBFE", background: "#fff", color: "#1D4ED8", borderRadius: 4, cursor: "pointer" } }, "−"),
            React.createElement("b", { style: { minWidth: 30, textAlign: "center", color: _fRnAdjEff ? "#1D4ED8" : "#94A3B8" } }, _rnAdjFmt(_fRnAdjEff)),
            React.createElement("button", { type: "button", onClick: function() { setFRnAdj(_fRnAdjEff + 1); }, style: { padding: "0 6px", fontSize: 12, fontWeight: 800, border: "1px solid #BFDBFE", background: "#fff", color: "#1D4ED8", borderRadius: 4, cursor: "pointer" } }, "＋"),
            (fRnAdj == null && _fRnTier) ? React.createElement("span", { style: { fontSize: 9.5, color: "#64748B", whiteSpace: "nowrap" } }, "自動") : null,
            (_fRnAdjEff !== 0) ? React.createElement("button", { type: "button", onClick: function() { setFRnAdj(0); }, style: { padding: "0 6px", fontSize: 10, fontWeight: 700, border: "1px solid #CBD5E1", background: "#fff", color: "#64748B", borderRadius: 4, cursor: "pointer" } }, "外す") : null,
            (!isEdit && fRnAdj != null && _fRnTier) ? React.createElement("button", { type: "button", onClick: function() { setFRnAdj(null); }, style: { padding: "0 6px", fontSize: 10, fontWeight: 700, border: "1px solid #CBD5E1", background: "#fff", color: "#64748B", borderRadius: 4, cursor: "pointer" } }, "自動に戻す") : null) : null,
          React.createElement("span", { title: "\u57fa\u6e96\u30e9\u30a4\u30f3\uff0bVAP\u5024\uff1d\u4e88\u5b9a\u30a8\u30f3\u30c8\u30ea\u30fc\u4fa1\u683c", style: { fontSize: 11, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, (fKakudo === "B" ? "\u2192 \u6700\u7d42EP\u2460 " : "\u2192 \u6700\u7d42EP "), React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#1E3A8A" } }, _epTxt), "\u5186")];
        return _kids;
      })();
    return { vap: _k[0], adj: _k[1], rn: _k[2], ep: _k[3], ana: React.createElement(_VapAnaPanel, { data: data, stock: fStock, tags: fTags, vap: fVap, adj: fVapAdj, onAdj: function(k) { setFVapAdj(k); }, excludeId: isEdit ? initSig.id : null, inline: true }) }; }
  // 2026-11-26 分割（B・D・F）の EP② の補正欄（VAP補正・RN補正）＝EP②の箱の中（ユーザー指示）。px＝EP②の株価。
  function _ep2AdjEl(px) {
    var e = _fEp2Of(px); if (!e) return null;
    var _bS = function(bd, c) { return { padding: "0 6px", fontSize: 12, fontWeight: 800, border: "1px solid " + bd, background: "#fff", color: c, borderRadius: 4, cursor: "pointer" }; };
    var _sub = { padding: "0 6px", fontSize: 10, fontWeight: 700, border: "1px solid #CBD5E1", background: "#fff", color: "#64748B", borderRadius: 4, cursor: "pointer" };
    var _vapOk = _vapMode && fVap !== "" && !isNaN(Number(fVap));
    var adjEl = _vapOk ? React.createElement("div", { title: "EP②（直上VAP）に足すVAP補正（円）。自動＝①の補正値（①が大中RN×VAP0の例外なら設定の補正値）・直上VAPが50円単位ならマイナス補正なし", style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 6, background: e.adj ? "#FFFBEB" : "#F8FAFC", border: "1px solid " + (e.adj ? "#FCD34D" : "#E2E8F0"), fontSize: 11 } },
      React.createElement("span", { style: { color: "#92400E", fontWeight: 700 } }, "補正"),
      React.createElement("button", { type: "button", onClick: function() { setFEp2Adj(e.adj - 1); }, style: _bS("#FCD34D", "#92400E") }, "−"),
      React.createElement("b", { style: { minWidth: 30, textAlign: "center", color: e.adj ? "#B45309" : "#94A3B8" } }, (e.adj > 0 ? "+" : "") + e.adj + "円"),
      React.createElement("button", { type: "button", onClick: function() { setFEp2Adj(e.adj + 1); }, style: _bS("#FCD34D", "#92400E") }, "＋"),
      fEp2Adj == null ? React.createElement("span", { style: { fontSize: 9.5, color: "#64748B", whiteSpace: "nowrap" } }, "自動" + (_vapLvBigRn(px) && e.auto >= 0 ? "（50円単位のためマイナス補正なし）" : "")) : React.createElement("button", { type: "button", onClick: function() { setFEp2Adj(null); }, style: _sub }, "自動に戻す")) : null;
    var rnEl = (e.tier || e.rn) ? React.createElement("div", { title: "EP②の株価（直上VAP＋補正）がちょうどRNのときに足す補正（円）。新規は設定の値が自動で入ります", style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 6, background: e.rn ? "#EFF6FF" : "#F8FAFC", border: "1px solid " + (e.rn ? "#BFDBFE" : "#E2E8F0"), fontSize: 11 } },
      React.createElement("span", { style: { color: "#1D4ED8", fontWeight: 800 } }, "RN補正" + (e.tier ? "（" + _rnTierLabel(e.tier) + "）" : "")),
      React.createElement("button", { type: "button", onClick: function() { setFEp2Rn(e.rn - 1); }, style: _bS("#BFDBFE", "#1D4ED8") }, "−"),
      React.createElement("b", { style: { minWidth: 30, textAlign: "center", color: e.rn ? "#1D4ED8" : "#94A3B8" } }, _rnAdjFmt(e.rn)),
      React.createElement("button", { type: "button", onClick: function() { setFEp2Rn(e.rn + 1); }, style: _bS("#BFDBFE", "#1D4ED8") }, "＋"),
      (fEp2Rn == null && e.tier && !isEdit) ? React.createElement("span", { style: { fontSize: 9.5, color: "#64748B", whiteSpace: "nowrap" } }, "自動") : null,
      e.rn !== 0 ? React.createElement("button", { type: "button", onClick: function() { setFEp2Rn(0); }, style: _sub }, "外す") : null) : null;
    if (!adjEl && !rnEl) return null;
    return React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } }, adjEl, rnEl);
  }
  function _vapBoxEls() { var _p = _vapParts(); return [React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 } }, _p.vap, _p.adj, _p.rn, _p.ep), _p.ana]; }
  function _alphaMemoEl() { return React.createElement("div", { style: { marginBottom: 8 } },
        React.createElement("div", { style: { fontSize: 12, color: "#666", fontWeight: 600, marginBottom: 4 } }, _vapMode ? "VAPメモ" : "αメモ"),
        React.createElement(FastInput, { multiline: true, autoResize: true, value: fAlphaMemo, onChange: function(v) { setFAlphaMemo(v); }, placeholder: "", rows: 2, style: Object.assign({}, I, { fontFamily: "inherit", resize: "none", overflow: "hidden", minHeight: 44 }) })
      ); }
  return React.createElement("div", {
    style: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", zIndex: 10000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 20, overflowY: "auto", overscrollBehavior: "contain" }   /* 2026-11-22 端まで来ても後ろの画面へスクロールを渡さない */
  },
    React.createElement("div", {
      style: { background: "#fff", borderRadius: 12, padding: 20, maxWidth: 780, width: "100%", maxHeight: "90vh", overflowY: "auto", overscrollBehavior: "contain" }
    },
      React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 } },
        React.createElement("div", { style: { fontSize: 16, fontWeight: 700 } }, isEdit ? "📝 エントリー記録 編集" : "📝 新規エントリー記録"),
        React.createElement("button", {
          onClick: onClose,
          style: { background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#888", padding: 4 }
        }, "×")
      ),
      
      React.createElement("div", { style: SH_ }, "基本情報"),
      React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1fr)", gap: 8, marginBottom: 8 } },
        React.createElement("label", { style: Object.assign({}, L, { minWidth: 0 }) }, "銘柄",
          React.createElement("select", { value: fStock, onChange: function(e) { setFStock(e.target.value); setFItemId(null); }, style: Object.assign({}, I, { width: "100%", minWidth: 0 }) },
            allStocks.map(function(s) { return React.createElement("option", { key: s, value: s }, _stkLbl(s)); }))
        ),
        React.createElement("label", { style: Object.assign({}, L, { minWidth: 0 }) }, "日付",
          React.createElement("div", { style: { display: "flex", gap: 4 } },
            React.createElement("input", { type: "date", value: fDate, onChange: function(e) { setFDate(e.target.value); }, style: Object.assign({}, I, { flex: 1, minWidth: 0 }) }),
            React.createElement("button", {
              onClick: function() { setFDate(todayStr()); },
              style: { padding: "0 10px", fontSize: 11, background: "#f5f4f0", border: "1px solid #ddd", borderRadius: 5, cursor: "pointer" }
            }, "今日")
          )
        ),
        React.createElement("label", { style: Object.assign({}, L, { minWidth: 0 }) }, "時刻",
          React.createElement("div", { style: { display: "flex", gap: 4 } },
            React.createElement("div", { role: "button", onClick: function(e) { e.preventDefault(); setFTimeOpen(!fTimeOpen); }, style: Object.assign({}, I, { flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", paddingLeft: 6, paddingRight: 6, cursor: "pointer", fontVariantNumeric: "tabular-nums", color: fTime ? "#222" : "#aaa", border: fTimeOpen ? "1px solid #0a6cff" : I.border }) }, fTime || "--:--"),
            React.createElement("button", {
              onClick: function() {
                var n = new Date();
                setFTime(String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0"));
              },
              style: { padding: "0 6px", fontSize: 11, background: "#f5f4f0", border: "1px solid #ddd", borderRadius: 5, cursor: "pointer" }
            }, "現在")
          )
        )
      ),
      fTimeOpen ? React.createElement("div", { style: { display: "flex", justifyContent: "flex-end" } }, React.createElement(_TimeDialPicker, { key: "tp" + fTime, value: fTime, onCommit: function(v) { setFTime(v); setFTimeOpen(false); }, onCancel: function() { setFTimeOpen(false); } })) : null,
      _fCollPv ? React.createElement(_ElCollFormBox, { pv: _fCollPv, sel: (fCollSel && (fCollSel === "__me__" || _fCollPv.list.some(function(e) { return e.key === fCollSel; }))) ? fCollSel : null, onPick: setFCollSel }) : null,
      
      React.createElement("div", { style: SH_ }, "売/買"),
      React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap", alignItems: "stretch" } },   // 2026-11-20i 売/買の右にも基準ライン（数値）欄＝下の欄と同じ state（ユーザー指示・元の欄も残す・狭い画面は折り返し）
        ["空売", "買い"].map(function(val) {
          var on = fTradeType === val;
          var col = val === "空売" ? "#C0392B" : "#1E8449";
          var bg  = val === "空売" ? "#FCEBEB" : "#EAF3DE";
          return React.createElement("button", {
            key: val,
            onClick: function() { setFTradeType(val); },
            style: {
              flex: "1 1 90px", minWidth: 80, minHeight: 26, padding: "0 12px", fontSize: 12, lineHeight: 1.2, fontWeight: 700, boxSizing: "border-box",   /* 2026-11-20j 高さを基準ライン欄に揃える（行は stretch＝欄の高さに伸びる）*/
              border: on ? "1.5px solid " + col : "1px solid #ddd",
              background: on ? bg : "#fff",
              color: on ? col : "#888",
              borderRadius: 6, cursor: "pointer", textAlign: "center"
            }
          }, val);
        }).concat([React.createElement("div", { key: "lv_tt", style: { display: "flex", alignItems: "center", flex: "0 0 auto" } }, _lvPriceBox("lv_tt"))])
      ),
      
      // 2026-11-11j 分足欄（1・5）は画面から外した（ユーザー決定）＝シグナル詳細の1分／5分タブで入力するため。記録の minBar は保存時に詳細から自動で埋める（_autoMinBars）。水準線値欄は残す。
      React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8, alignItems: "center" } },
        false && ["1", "5"].map(function(_mb) {
          var on = fMinBars.indexOf(_mb) >= 0;
          return React.createElement("button", {
            key: _mb,
            onClick: function() { setFMinBars(function(_prev) { return (_prev.indexOf(_mb) >= 0) ? _prev.filter(function(_x) { return _x !== _mb; }) : _prev.concat([_mb]); }); },
            style: {
              minWidth: 38, padding: "5px 12px", fontSize: 13, fontWeight: 800,
              border: on ? "1.5px solid #166534" : "1px solid #ddd",
              background: on ? "#EAF7EE" : "#fff",
              color: on ? "#166534" : "#888",
              borderRadius: 6, cursor: "pointer", textAlign: "center"
            }, "data-mb": _mb
          }, _mb);
        }),
        null   // 2026-11-20b 上の水準線値欄は撤去（ユーザー指示・OS欄の水準線値だけ）。旧： 2026-07-20b 分足欄の右に水準線値欄（下のOS見出し右の欄と同じ部品・同じstate＝相互に自動反映）。早い段階で入れておくとRN加算自動判定が効く
      ),

      React.createElement("div", { style: Object.assign({}, SH_, { display: "flex", alignItems: "center", gap: 8 }) },
        React.createElement("span", null, "🎯 エントリーシグナル"),
        React.createElement("button", {
          onClick: function() { _setRnMode(function(v) { return !v; }); },
          title: "シグナルの名前変更・削除・昇格（仮→通常）ができます",
          style: { fontSize: 10, fontWeight: 700, letterSpacing: 0, textTransform: "none", padding: "2px 8px", borderRadius: 5, cursor: "pointer",
            border: "1px solid " + (_rnMode ? "#0EA5E9" : "#ddd"), background: _rnMode ? "#E0F2FE" : "#fff", color: _rnMode ? "#0369A1" : "#777" } },
          _rnMode ? "✎ 編集中（押して終了）" : "✎ 編集"),
        _rnMode ? React.createElement("span", { style: { fontSize: 10, fontWeight: 600, letterSpacing: 0, textTransform: "none", color: "#0369A1" } },
          "シグナルを押す＝名前変更／✕＝一覧から削除／⬆＝仮を通常へ昇格") : null),
      React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 } },
        _sgList("signalTags", signalTags).concat(fTags.filter(function(_o) { return signalTags.indexOf(_o) < 0 && !_isProvT(_o); })).map(function(t) {
          // 孤児タグ（マスターから消えたタグ）の一覧から**仮タグは除く**＝下段に出るので上段で「✕削除」扱いにしない。
          var on = fTags.includes(t);
          var _chip = React.createElement("button", {
            key: t,
            onClick: function() {
              if (_sgMovedRef.current) { _sgMovedRef.current = false; return; }   // ドラッグで並べ替えた直後のクリックは無視 2026-11-24
              // 名前変更モード中は選択ではなく改名。マスターに無い孤児タグは改名対象にしない（消す対象なので）。
              if (_rnMode) { if (signalTags.indexOf(t) >= 0) _renameSigTag(t, false); return; }
              if (signalTags.indexOf(t) >= 0) { setFSigTfPop(fSigTfPop === t ? null : t); return; }   // 2026-11-22 押すと分足の小窓（選ぶと選択）
              // 排他: 通常シグナルを付けたら、選択中の仮シグナルとカスタムタグは外す。
              setFTags(function(prev) { return on ? prev.filter(function(x) { return x !== t; }) : prev.concat([t]); });   // 仮と一緒に選べる 2026-11-09
              if (!on) setFIsCustom(false);
            },
            style: {
              padding: "6px 10px", fontSize: 12, fontWeight: 600,
              border: _rnMode && signalTags.indexOf(t) >= 0 ? "1.5px dashed #0EA5E9" : (on ? "1.5px solid #FB923C" : "1px solid #ddd"),
              background: on ? "#FFEDD5" : "#fff",
              color: on ? "#9A3412" : "#555",
              borderRadius: 6, cursor: "pointer"
            }
          }, signalTags.indexOf(t) < 0 ? React.createElement("span", null, t, React.createElement("span", { style: { color: "#B91C1C", fontWeight: 800, marginLeft: 4 } }, "✕削除")) : _sigTfChipLbl(t, on));
          // 編集中はチップの右に削除ボタンを並べる（マスターにあるタグだけ＝孤児タグはここでは消さない）。
          if (!_rnMode && signalTags.indexOf(t) >= 0) return React.createElement("span", Object.assign({ key: "sw_" + t }, _sgDragProps(t, "signalTags", signalTags, { position: "relative", display: "inline-flex" })), _chip,
            _sigTfPopEl(t, on, function() { setFTags(function(prev) { return prev.indexOf(t) >= 0 ? prev : prev.concat([t]); }); setFIsCustom(false); }, function() { setFTags(function(prev) { return prev.filter(function(x) { return x !== t; }); }); }, "#C2410C"));
          if (!_rnMode || signalTags.indexOf(t) < 0) return _chip;
          return React.createElement("span", Object.assign({ key: "w_" + t }, _sgDragProps(t, "signalTags", signalTags, { display: "inline-flex", alignItems: "center", gap: 2 })),
            _chip,
            React.createElement("button", {   // 仮へ降格 2026-11-05（⬆昇格の逆）
              onClick: function() { _demoteSigTag(t); },
              title: "「" + t + "」を仮シグナルへ降格します（このタグだけの過去記録も合計から外れます）",
              style: { padding: "5px 7px", fontSize: 11, fontWeight: 800, border: "1px solid #86EFAC", background: "#F0FDF4", color: "#15803D", borderRadius: 6, cursor: "pointer" }
            }, "⬇"),
            React.createElement("button", {
              onClick: function() { _delSigTag(t, false); },
              title: "「" + t + "」をシグナル一覧から削除します",
              style: { padding: "5px 7px", fontSize: 11, fontWeight: 800, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", borderRadius: 6, cursor: "pointer" }
            }, "✕"));
        }),
        (function() {
          var on = fIsCustom;
          return React.createElement("button", {
            key: "__custom__",
            onClick: function() {
              // 排他: カスタムタグを付けたら仮シグナルの選択を外す。
              if (!on) setFTags(function(prev) { return prev.filter(function(x) { return !_isProvT(x); }); });
              setFIsCustom(!on);
            },
            style: {
              padding: "6px 10px", fontSize: 12, fontWeight: 600,
              border: on ? "1.5px solid #6366F1" : "1px solid #ddd",
              background: on ? "#EEF2FF" : "#fff",
              color: on ? "#4338CA" : "#555",
              borderRadius: 6, cursor: "pointer"
            }
          }, "＋ その他");
        })(),
        // シグナル名をその場でマスターに追加する 2026-09-22b。「＋ その他」（この記録限りのカスタムタグ）とは別物。
        React.createElement("button", {
          key: "__addsig__",
          onClick: function() { _addSigTag(false); },
          title: "シグナル名を追加します（設定のシグナル管理にも反映されます）",
          style: { padding: "6px 10px", fontSize: 12, fontWeight: 700, border: "1px dashed #FB923C",
            background: "#fff", color: "#C2410C", borderRadius: 6, cursor: "pointer" }
        }, "＋ シグナル追加")
      ),
      // ── 仮シグナル（下段）2026-09-22 ──
      // 通常シグナルの下に独立した行として並べる。合計損益には入らないが件数・到達・勝率と分析母数には残るジャンル。
      // 2026-09-22b 当初は「1件も登録が無ければ行ごと出さない」にしていたが、それだとこのフォームから
      // 仮シグナルの存在に気づけず、登録画面（設定）にも辿り着けなかった。常時表示に変更し、
      // 未登録のときは見出しと「＋ 仮シグナル追加」だけが出る＝1行ぶんの軽さで入口になる。
      React.createElement("div", { style: { marginBottom: 6 } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 4 } },
          React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: "#15803D", background: "#DCFCE7", border: "1px solid #86EFAC", borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" } }, "仮シグナル"),
          React.createElement("span", { style: { fontSize: 10, color: "#94A3B8", fontWeight: 600 } }, "合計損益には算入しません（件数・到達・勝率と分析には残ります）")),
        React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6 } },
          _sgList("provSignalTags", provTags).map(function(t) {
            var on = fTags.includes(t);
            var _chip = React.createElement("button", {
              key: "prov_" + t,
              onClick: function() {
                if (_sgMovedRef.current) { _sgMovedRef.current = false; return; }   // ドラッグ直後のクリックは無視 2026-11-24
                if (_rnMode) { _renameSigTag(t, true); return; }
                setFSigTfPop(fSigTfPop === t ? null : t); return;   // 2026-11-22 押すと分足の小窓（選ぶと選択）
                // 排他: 仮シグナルを付けたら通常シグナルとカスタムタグは外す。仮同士は複数選べる。
                setFTags(function(prev) { return on ? prev.filter(function(x) { return x !== t; }) : prev.concat([t]); });   // 通常と一緒に選べる 2026-11-09
                if (!on) setFIsCustom(false);
              },
              style: {
                padding: "6px 10px", fontSize: 12, fontWeight: 600,
                border: _rnMode ? "1.5px dashed #0EA5E9" : (on ? "1.5px solid #22C55E" : "1px solid #ddd"),
                background: on ? "#DCFCE7" : "#fff",
                color: on ? "#15803D" : "#555",
                borderRadius: 6, cursor: "pointer"
              }
            }, _sigTfChipLbl(t, on));
            if (!_rnMode) return React.createElement("span", Object.assign({ key: "spw_" + t }, _sgDragProps(t, "provSignalTags", provTags, { position: "relative", display: "inline-flex" })), _chip,
              _sigTfPopEl(t, on, function() { setFTags(function(prev) { return prev.indexOf(t) >= 0 ? prev : prev.concat([t]); }); setFIsCustom(false); }, function() { setFTags(function(prev) { return prev.filter(function(x) { return x !== t; }); }); }, "#15803D"));
            return React.createElement("span", Object.assign({ key: "wp_" + t }, _sgDragProps(t, "provSignalTags", provTags, { display: "inline-flex", alignItems: "center", gap: 2 })),
              _chip,
              React.createElement("button", {
                onClick: function() { _promoteSigTag(t); },
                title: "「" + t + "」を通常シグナルへ昇格します（このタグの過去記録も合計に算入されるようになります）",
                style: { padding: "5px 7px", fontSize: 11, fontWeight: 800, border: "1px solid #86EFAC", background: "#F0FDF4", color: "#15803D", borderRadius: 6, cursor: "pointer" }
              }, "⬆"),              React.createElement("button", {

                onClick: function() { _delSigTag(t, true); },
                title: "「" + t + "」を仮シグナル一覧から削除します",
                style: { padding: "5px 7px", fontSize: 11, fontWeight: 800, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", borderRadius: 6, cursor: "pointer" }
              }, "✕"));
          }),
          React.createElement("button", {
            key: "__addprov__",
            onClick: function() { _addSigTag(true); },
            title: "仮シグナル名を追加します（設定の仮シグナル管理にも反映されます）",
            style: { padding: "6px 10px", fontSize: 12, fontWeight: 700, border: "1px dashed #22C55E",
              background: "#fff", color: "#15803D", borderRadius: 6, cursor: "pointer" }
          }, "＋ 仮シグナル追加"))),
      fTags.length ? React.createElement("div", { style: { marginBottom: 6 } },
        // シグナル詳細（3セクション化 2026-07-07c・案A縦積み）: 選択中の各シグナルの直下に①底抜け(単一)/②起点(単一)/③その他特徴(複数)のチップ行を表示。再タップ解除・任意（未選択=分析では「未分類」）。
        // 候補はセクション別custom.sigDetails2[タグ]={b,k,f}（タグに無ければ旧custom.sigDetails[タグ]を各セクションへ複製表示）。追加/改名/削除/並び替えの書き込みは_writeSec経由でsigDetails2のみ（旧キーは旧端末互換のため凍結）。
        fTags.map(function(_dt) {
          var _m2raw = (custom.sigDetails2 || {})[_dt];
          var _seed = ((custom.sigDetails || {})[_dt] || []);
          var _m2 = (_m2raw && typeof _m2raw === "object") ? { b: (_m2raw.b || []), k: (_m2raw.k || []), f: (_m2raw.f || []) } : { b: _seed, k: _seed, f: _seed };
          var _ktK = _elKitenKey(custom, _dt);   // 起点のセクション（共通リスト）2026-10-29e
          var _rowTfs = function(sc) { return (sc.key === "b" && _elBShared(custom, _dt)) ? [""] : _EL_TFS; };   // 基準ラインは1・5分共通の1行 2026-10-29j
          // 2026-10-29l 分足ごとの欄はタブで切り替え（ユーザー決定「分足のタブで切替」）。1・5分共通の欄（基準ライン）はタブの上。
          //   タブには未入力の印（その分足で必須の欄が空）＝「●未」。選んだ分足の段だけを描く（保存の中身は不変）。
          var _selTf = (fDetTf && fDetTf[_dt]) || "1";
          var _secsAll = _elSigSecs(data, _dt);
          if (!_secsAll.length) return null;   // 詳細なしのシグナル（detHide）は詳細欄ごと出さない 2026-11-01
          var _firstTfIdx = -1; _secsAll.forEach(function(sc, i) { if (_firstTfIdx < 0 && _rowTfs(sc).length > 1) _firstTfIdx = i; });
          var _tfMissing = function(tf) { return _secsAll.some(function(sc) { return sc.req && _rowTfs(sc).length > 1 && !((((fSigDetail && fSigDetail[_dt]) || {})[sc.key + tf] || []).length); }) || (!isEdit && _secsAll.some(function(sc) { return sc.key === _ktK; }) && !((((fKitenAt || {})[_dt] || {})[tf] || {}).t)); };   // 起点の足の時刻（新規は必須）2026-11-05
          var _tabBar = React.createElement("div", { style: { display: "flex", gap: 4, margin: "4px 0 6px", borderBottom: "1px solid #FED7AA" } },
            _EL_TFS.map(function(tf) {
              var on = tf === _selTf, miss = _tfMissing(tf);
              return React.createElement("button", { key: tf, type: "button", onClick: function() { setFDetTf(function(p) { var o = Object.assign({}, p); o[_dt] = tf; return o; }); },
                style: { padding: "4px 14px", fontSize: 11, fontWeight: 800, cursor: "pointer", border: "1px solid " + (on ? "#FDBA74" : "transparent"), borderBottom: on ? "1px solid #FFFBF5" : "1px solid transparent", marginBottom: -1, borderRadius: "6px 6px 0 0", background: on ? "#FFFBF5" : "transparent", color: on ? (tf === "1" ? "#0369A1" : "#7C3AED") : "#A8977C" } },
                tf + "分足", miss ? React.createElement("span", { style: { marginLeft: 4, fontSize: 9, color: "#DC2626" } }, "未") : null);
            }));
          if (Array.isArray(custom.sigKitenList)) { _m2 = Object.assign({}, _m2); _m2[_ktK] = custom.sigKitenList; }
          _m2 = Object.assign({}, _m2, { p: Array.isArray(custom.sigKitenList) ? custom.sigKitenList : [] });   // 通過ライン＝起点と同じ共通リスト 2026-10-29f
          var _curSec = (fSigDetail && fSigDetail[_dt]) || {};   // 段キー（b1・b5…）2026-10-29h
          // セクション別リストの書き込みヘルパー（prevベース）: sigDetails2[_dt]が無ければ旧リストから3セクションを実体化してから対象セクションを更新。_listは配列 or (現リスト)=>新リスト。
          var _writeSec = function(prev, _secKey, _list) {
            var _c = Object.assign({}, prev.custom || {});
            var _all = Object.assign({}, _c.sigDetails2 || {});
            var _cur = _all[_dt];
            var _base = (_cur && typeof _cur === "object")
              ? { b: (_cur.b || []).slice(), k: (_cur.k || []).slice(), f: (_cur.f || []).slice() }
              : (function() { var _s0 = (((prev.custom || {}).sigDetails || {})[_dt] || []); return { b: _s0.slice(), k: _s0.slice(), f: _s0.slice() }; })();
            if (_secKey === "p" || _secKey === _elKitenKey(_c, _dt)) {   // 起点・通過ラインは全シグナル共通＝正本へ書いて全シグナルに配る 2026-10-29e/f
              var _kt0 = Array.isArray(_c.sigKitenList) ? _c.sigKitenList.slice() : _base[_secKey];
              return _elKitenWrite(_c, (typeof _list === "function") ? _list(_kt0) : _list);
            }
            _base[_secKey] = (typeof _list === "function") ? _list(_base[_secKey]) : _list;
            _all[_dt] = _base;
            _c.sigDetails2 = _all;
            return _c;
          };
          return React.createElement("div", { key: "det_" + _dt, style: { margin: "0 0 6px 12px", padding: "7px 9px", borderLeft: "2px solid #FDBA74", background: "#FFFBF5" } },
            React.createElement("div", { style: { fontSize: 11, color: "#9A3412", fontWeight: 700, marginBottom: 5 } }, "└ " + _dt + " の詳細（" + _elSigSecs(data, _dt).filter(function(x) { return x.req; }).map(function(x) { return x.num; }).join("") + "は必須）",
              React.createElement("span", { style: { fontSize: 9, color: "#C4B5A4", fontWeight: 600, marginLeft: 6 } }, "チップをドラッグで並び替え（同セクション内）")),
            (function() {
            // 📈 2026-11-05 分足のタブをやめて「1分足」「5分足」のパネルを両方とも最初から出す（ユーザー決定）。1・5分共通の欄（基準ライン）は上。
            //   各パネル＝CA の足から描くミニチャート＋右に縦の並び（上＝水準線/基準ライン、下＝起点）＋起点のチップと「起点の足の時刻」（無しなら株価）＋通過ライン（自動／✎手で直す）。
            var _renderSec = function(_sc, _si, _onlyTf, _noFlow) {
              var _cands0 = _m2[_sc.key];
              if (_sc.key === "p" && _onlyTf && caLine.st === "ok" && !((fPassMan[_dt] || {})[_onlyTf])) {
                return React.createElement("div", { key: "pauto" + _onlyTf, style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", margin: "2px 0 4px" } },
                  React.createElement("span", { style: { fontSize: 10, color: "#B45309", fontWeight: 700 } }, _sc.label),
                  React.createElement("span", { style: { fontSize: 9.5, color: "#16A34A", fontWeight: 700 } }, "自動"),
                  React.createElement("button", { type: "button", onClick: function() { setFPassMan(function(pv) { var o = Object.assign({}, pv); o[_dt] = Object.assign({}, o[_dt] || {}); o[_dt][_onlyTf] = true; return o; }); },
                    style: { fontSize: 9.5, padding: "1px 7px", border: "1px solid #ddd", borderRadius: 5, background: "#fff", color: "#777", cursor: "pointer" } }, "✎ 手で直す"),
                  _snlFlowBlock(_dt, _onlyTf, _curSec));   // 並び（基準ライン↑通過ライン↑起点）は③に 2026-11-07
              }
              if (_sc.key === "p" && _onlyTf && caLine.st === "ok" && !_noFlow) return React.createElement(React.Fragment, { key: "pman" + _onlyTf }, _renderSec(_sc, _si, _onlyTf, true), _snlFlowBlock(_dt, _onlyTf, _curSec));
              return React.createElement(React.Fragment, { key: _sc.key + (_onlyTf || "") }, null, React.createElement("div", { style: { margin: "2px 0 6px" } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 3 } },
                  // セクション名はシグナルごとに変えられる。2026-09-28b まで「✎ 名前変更」モード中だけ見出しを押せる作りだったが、
                  // モードの裏に隠れていて気づけなかった（仮シグナル行を条件付き表示にしたときと同じ失敗）。
                  // 常時見える小さな ✎ を置き、モード無しで直接変えられるようにした 2026-09-28c。
                  React.createElement("span", { style: { fontSize: 10, color: "#B45309", fontWeight: 700 } }, _sc.label,
                    React.createElement("span", { style: { fontSize: 9, color: "#C4B5A4", fontWeight: 600, marginLeft: 4 } }, _sc.multi ? (_sc.req ? "（複数可・必須" + (_sc.ordered ? "・選択順に上から" : "") + "）" : "（複数可）") : "（1つまで）")),   // 通過ラインは選択順の説明 2026-10-29i
                  (_sc.key === "b" || _sc.key === "p") ? null : React.createElement("button", {   // ①（基準ライン）・通過ラインは固定名＝✎を出さない 2026-10-21
                    onClick: function() { _renameSigSec(_dt, _sc); },
                    title: "「" + _dt + "」の" + _sc.num + "セクション名を変更します（このシグナルだけ・過去の記録の中身は変わりません）",
                    style: { fontSize: 9, fontWeight: 700, lineHeight: 1.4, padding: "0 4px", marginLeft: -2,
                      border: "1px solid #E7D9C4", background: "#fff", color: "#A8977C", borderRadius: 4, cursor: "pointer" }
                  }, "✎")),
                (_sc.key === _ktK && _onlyTf) ? _kitenInputs(_dt, _onlyTf) : null,
                _rowTfs(_sc).filter(function(t) { return _onlyTf ? t === _onlyTf : !t; }).map(function(_tf) {   // 1分足・5分足の段（ユーザー要望 2026-10-29h）。選択肢（マスター）は共通・選択は段ごと。基準ラインは共通の1行（_tf ""）
                  var _rk = _sc.key + _tf;
                  var _cands = (fDetOrder && fDetOrder.tag === _dt && fDetOrder.sec === _rk) ? fDetOrder.list : _cands0;
                  if (_sc.key === "p") _cands = _cands.filter(function(x) { return x !== _EL_PASS_NONE; });   // 「無し」は専用チップ＝リストに入っていても重ねて出さない 2026-10-29l
                  var _curArr = _curSec[_rk] || [];
                  var _list = _cands.concat(_curArr.filter(function(_x) { return _cands.indexOf(_x) < 0 && !(_sc.key === "p" && _x === _EL_PASS_NONE); }));   // 選択済みのマスター外(孤児)も末尾に表示（通過ラインの「無し」は専用チップ）
                  return React.createElement(React.Fragment, { key: _rk }, React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 6, marginTop: 3 } },
                  (!_tf || _sc.key === "p") ? React.createElement("div", { style: { flexShrink: 0, width: "auto", paddingTop: _tf ? 1 : 4, fontSize: 10, fontWeight: 800, color: "#B45309" } }, null,
                    _sc.key === "p" ? React.createElement("button", {   // 通過ラインのリセット（その分足の段だけ・確認なし・ユーザー決定）2026-10-29f/h
                      type: "button",
                      onClick: function() { setFSigDetail(function(prev) { var _pe = prev[_dt]; if (!_pe || !(_pe[_rk] || []).length) return prev; var _o = Object.assign({}, prev); var _ne = _secClone(_pe); _ne[_rk] = []; _o[_dt] = _ne; return _o; }); },
                      title: _tf + "分足の通過ラインの選択を全部外します",
                      style: { display: "block", marginTop: 3, fontSize: 9, fontWeight: 700, lineHeight: 1.4, padding: "0 4px", border: "1px solid #E7D9C4", background: "#fff", color: "#A8977C", borderRadius: 4, cursor: "pointer", whiteSpace: "nowrap" }
                    }, "↺リセット") : null) : null,
                  React.createElement("div", { style: { flex: 1, minWidth: 0 } },
                React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" } },
                  _list.map(function(_dn) {
                    var _on = _curArr.indexOf(_dn) >= 0;
                    var _isOrphan = _cands.indexOf(_dn) < 0;
                    var _dragSt = _detDragRef.current;
                    var _dragging = !!(_dragSt && _dragSt.started && _dragSt.tag === _dt && _dragSt.sec === _rk && _dragSt.name === _dn);
                    return React.createElement("span", { key: _dn,
                      "data-dettag": _dt, "data-detsec": _rk, "data-detname": _dn,
                      onPointerDown: _isOrphan ? null : function(e) {
                        // setPointerCaptureはドラッグ開始時（下のpointermove）まで呼ばない＝タップ時にclickがキャプチャ先へretargetされ内側buttonのonClick（選択）が発火しない不具合の回避 2026-07-06g。
                        _detDragRef.current = { tag: _dt, sec: _rk, name: _dn, sx: e.clientX, sy: e.clientY, started: false, list: null };
                      },
                      onPointerMove: function(e) {
                        var d = _detDragRef.current;
                        if (!d || d.tag !== _dt || d.sec !== _rk || d.name !== _dn) return;
                        if (!d.started) {
                          if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 7) return;
                          d.started = true;
                          try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e0) {}
                          d.list = _cands0.slice();
                          _detMovedRef.current = true;
                          setFDetOrder({ tag: _dt, sec: _rk, list: d.list.slice() });
                          return;
                        }
                        // 2026-10-29 挿入位置を指の位置から決める（ユーザー報告「ドラッグで隣にしか動かない」）。
                        //   旧＝指の下のチップと入れ替え。指の下はたいてい掴んだチップ自身で、並びが詰め直されると指の下がずれて隣と行ったり来たりした。
                        //   新＝掴んだチップ以外の各チップについて「指がそのチップより後ろか」（下の行／同じ行で中心より右）を数え、その数＝挿入位置。
                        //   他のチップの並びは変わらないので、遠くへ一気に動かせて、往復もしない。
                        var _box = e.currentTarget.parentNode;
                        if (!_box) return;
                        var _rects = {};
                        Array.prototype.forEach.call(_box.querySelectorAll("[data-dettag]"), function(c) {
                          if (c.getAttribute("data-dettag") !== _dt || c.getAttribute("data-detsec") !== _rk) return;
                          _rects[c.getAttribute("data-detname")] = c.getBoundingClientRect();
                        });
                        var _others = d.list.filter(function(x) { return x !== d.name; });
                        var _at = 0, _px = e.clientX, _py = e.clientY;
                        _others.forEach(function(x) {
                          var rc = _rects[x]; if (!rc) return;
                          if (_py > rc.bottom || (_py >= rc.top && _px > rc.left + rc.width / 2)) _at++;
                        });
                        var lst = _others.slice(0, _at).concat([d.name]).concat(_others.slice(_at));
                        if (lst.join("\u0000") === d.list.join("\u0000")) return;
                        d.list = lst;
                        setFDetOrder({ tag: _dt, sec: _rk, list: lst.slice() });
                      },
                      onPointerUp: function() {
                        var d = _detDragRef.current;
                        _detDragRef.current = null;
                        if (d && d.started && d.list) {
                          var _fin = d.list.slice(), _fsec = _sc.key;   // 並びは分足に関係なく共通のマスター
                          save(function(prev) { return Object.assign({}, prev, { custom: _writeSec(prev, _fsec, _fin) }); });
                          setTimeout(function() { _detMovedRef.current = false; }, 0);
                        }
                        setFDetOrder(null);
                      },
                      onPointerCancel: function() { _detDragRef.current = null; _detMovedRef.current = false; setFDetOrder(null); },
                      style: { display: "inline-flex", alignItems: "center", gap: 1, touchAction: "none", position: _bTfMode(_dt, _sc, _tf) ? "relative" : null,
                        boxShadow: _dragging ? "0 2px 8px rgba(0,0,0,0.3)" : null,
                        transform: _dragging ? "scale(1.06)" : null,
                        opacity: _dragging ? 0.9 : null } },
                      React.createElement("button", {
                        onClick: function() {
                          if (_detMovedRef.current) { _detMovedRef.current = false; return; }
                          if (_bTfMode(_dt, _sc, _tf) && _sc.multi && !_sigTfOne(_dt)) { setFBTfPop((fBTfPop && fBTfPop.dt === _dt && fBTfPop.ln === _dn) ? null : { dt: _dt, ln: _dn, rk: _rk }); return; }   // 2026-11-20t 押すと分足のポップアップ
                          setFSigDetail(function(prev) {
                            var _o = Object.assign({}, prev);
                            var _pe = _o[_dt] || {};
                            var _e = _secClone(_pe);
                            if (_sc.multi) {
                              var _i = _e[_rk].indexOf(_dn);
                              if (_i >= 0) _e[_rk].splice(_i, 1); else _e[_rk].push(_dn);   // 末尾に足す＝通過ラインは押した順（外すと後ろが詰まる）
                              if (_sc.key === "p" && _i < 0) _e[_rk] = _e[_rk].filter(function(x) { return x !== _EL_PASS_NONE; });   // 線を選んだら「無し」は外れる
                            } else {
                              _e[_rk] = (_e[_rk] === _dn) ? null : _dn;   // 単一セクション用（①②は2026-10-29から複数＝今は使われない）
                            }
                            if (_secAny(_e)) _o[_dt] = _e; else delete _o[_dt];
                            return _o;
                          });
                        },
                        style: { padding: "4px 9px", fontSize: 11, fontWeight: 600,
                          border: _on ? "1.5px solid #D97706" : "1px solid #ddd",
                          background: _on ? "#FEF3C7" : "#fff", color: _on ? "#92400E" : "#777",
                          borderRadius: 6, cursor: "pointer" }
                      }, (_sc.ordered && _on) ? React.createElement("span", { style: { display: "inline-block", minWidth: 13, marginRight: 4, padding: "0 3px", fontSize: 9, fontWeight: 800, lineHeight: "13px", borderRadius: 7, background: "#D97706", color: "#fff", textAlign: "center" } }, String(_curArr.indexOf(_dn) + 1)) : null,
                        (function() { if (!(_on && _bTfMode(_dt, _sc, _tf))) return _dn; var _t = (_bTfMapOf(_dt))[_dn], _a = String(_t || "").split(",").filter(Boolean);
                          return _a.length ? _dn + "(" + (_a.length >= 2 ? "1分・5分" : _a[0] + "分") + ")" : React.createElement(React.Fragment, null, _dn, React.createElement("span", { style: { color: "#DC2626", fontSize: 10 } }, "(分足?)")); })()),
                      (_bTfMode(_dt, _sc, _tf) && fBTfPop && fBTfPop.dt === _dt && fBTfPop.ln === _dn) ? React.createElement(React.Fragment, null,
                        React.createElement("div", { onClick: function() { setFBTfPop(null); }, style: { position: "fixed", inset: 0, zIndex: 60 } }),
                        React.createElement("div", { onPointerDown: function(e) { e.stopPropagation(); }, style: { position: "absolute", top: "100%", left: 0, marginTop: 3, zIndex: 61, display: "flex", alignItems: "center", gap: 4, padding: "5px 6px", background: "#fff", border: "1px solid #FDBA74", borderRadius: 7, boxShadow: "0 3px 10px rgba(0,0,0,0.18)", whiteSpace: "nowrap" } },
                          [["1", "1分足"], ["5", "5分足"], ["1,5", "両方"]].map(function(o) { var _cur = _on && String((_bTfMapOf(_dt))[_dn] || "") === o[0];
                            return React.createElement("button", { key: o[0], type: "button", onClick: function() {
                                if (!_on) setFSigDetail(function(prev) { var _o = Object.assign({}, prev); var _e = _secClone(_o[_dt] || {}); if (_e[_rk].indexOf(_dn) < 0) _e[_rk].push(_dn); _o[_dt] = _e; return _o; });
                                _bTfSet(_dt, _dn, o[0]); setFBTfPop(null); },
                              style: { padding: "3px 9px", fontSize: 11, fontWeight: 800, borderRadius: 5, cursor: "pointer", border: "1px solid #B45309", background: _cur ? "#B45309" : "#fff", color: _cur ? "#fff" : "#B45309" } }, o[1]); }),
                          _on ? React.createElement("button", { type: "button", onClick: function() {
                              setFSigDetail(function(prev) { var _o = Object.assign({}, prev); var _pe = _o[_dt]; if (!_pe) return prev; var _e = _secClone(_pe); _e[_rk] = _e[_rk].filter(function(x) { return x !== _dn; }); if (_secAny(_e)) _o[_dt] = _e; else delete _o[_dt]; return _o; });
                              _bTfSet(_dt, _dn, null); setFBTfPop(null); },
                            style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, borderRadius: 5, cursor: "pointer", border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C" } }, "外す") : null)) : null,
                      (fDetEdit && !_isOrphan) ? React.createElement(React.Fragment, null,
                        React.createElement("button", {
                          title: "この詳細の名前を変更（このセクションに付いた過去の記録の詳細も一括変更）",
                          onClick: function() { if (_detMovedRef.current) { _detMovedRef.current = false; return; } _detAddValRef.current = _dn; setFDetAdd({ tag: _dt, sec: _rk, val: _dn, old: _dn }); },
                          style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #93C5FD", background: "#EFF6FF", color: "#1D4ED8", borderRadius: 4, cursor: "pointer" }
                        }, "✎"),
                        React.createElement("button", {
                          title: "この詳細をこのセクションの候補から削除（過去の記録に付いた詳細はそのまま残ります）",
                          onClick: function() {
                            if (_detMovedRef.current) { _detMovedRef.current = false; return; }
                            setFDetAdd(null);
                            save(function(prev) { return Object.assign({}, prev, { custom: _writeSec(prev, _sc.key, function(_l) { return _l.filter(function(x) { return x !== _dn; }); }) }); });
                            setFSigDetail(function(prev) {
                              var _pe = prev[_dt]; if (!_pe) return prev;
                              var _e = _secClone(_pe);
                              if (_sc.multi) { var _hitD = false; _rowTfs(_sc).forEach(function(tf) { var _kk = _sc.key + tf; if (_e[_kk].indexOf(_dn) >= 0) { _hitD = true; _e[_kk] = _e[_kk].filter(function(x) { return x !== _dn; }); } }); if (!_hitD) return prev; }   // 両分足の段から外す 2026-10-29h
                              else { if (_e[_rk] !== _dn) return prev; _e[_rk] = null; }
                              var _o = Object.assign({}, prev);
                              if (_secAny(_e)) _o[_dt] = _e; else delete _o[_dt];
                              return _o;
                            });
                          },
                          style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", borderRadius: 4, cursor: "pointer" }
                        }, "×")
                      ) : null);
                  }),
                  _sc.key === "p" ? (function() {   // 通過ラインの「無し」＝他と排他（選ぶと線は外れる）2026-10-29f
                    var _nOn = _curArr.indexOf(_EL_PASS_NONE) >= 0;
                    return React.createElement("button", { type: "button",
                      onClick: function() { setFSigDetail(function(prev) { var _o = Object.assign({}, prev); var _pe = _o[_dt] || {}; var _ne = _secClone(_pe); _ne[_rk] = _nOn ? [] : [_EL_PASS_NONE]; _o[_dt] = _ne; return _o; }); },
                      style: { padding: "4px 9px", fontSize: 11, fontWeight: 600, border: _nOn ? "1.5px solid #D97706" : "1px solid #ddd", background: _nOn ? "#FEF3C7" : "#fff", color: _nOn ? "#92400E" : "#777", borderRadius: 6, cursor: "pointer" }
                    }, _EL_PASS_NONE);
                  })() : null,
                  (function() {
                    var _addOpen = !!(fDetAdd && fDetAdd.tag === _dt && fDetAdd.sec === _rk);
                    return React.createElement("button", {
                      onClick: function() {
                        if (_addOpen) { setFDetAdd(null); return; }
                        _detAddValRef.current = "";
                        setFDetAdd({ tag: _dt, sec: _rk, val: "" });
                      },
                      style: { padding: "4px 9px", fontSize: 11, fontWeight: 600, border: _addOpen ? "1px solid #0369A1" : "1px dashed #bbb", background: _addOpen ? "#EFF6FF" : "#fff", color: _addOpen ? "#0369A1" : "#888", borderRadius: 6, cursor: "pointer" }
                    }, _addOpen ? "✕ 閉じる" : "＋追加");
                  })(),
                  _cands.length ? React.createElement("button", {
                    onClick: function() { setFDetEdit(!fDetEdit); setFDetAdd(null); },
                    title: "詳細候補の名前変更・削除モード（✎で改名・×で削除）",
                    style: { padding: "4px 8px", fontSize: 10, fontWeight: 700, border: "1px solid " + (fDetEdit ? "#B91C1C" : "#ddd"), background: fDetEdit ? "#FEF2F2" : "#fff", color: fDetEdit ? "#B91C1C" : "#999", borderRadius: 6, cursor: "pointer" }
                  }, fDetEdit ? "完了" : "編集") : null
                ),
                (_sc.key === "p" && _curArr.length && _curArr[0] !== _EL_PASS_NONE) ? React.createElement("div", { style: { fontSize: 10, color: "#92400E", fontWeight: 700, marginTop: 4 } }, "上から：" + _curArr.join(" → ")) : null,
                (fDetAdd && fDetAdd.tag === _dt && fDetAdd.sec === _rk) ? React.createElement("div", { style: { display: "flex", gap: 5, marginTop: 6, alignItems: "center", flexWrap: "wrap" } },
                  fDetAdd.old != null ? React.createElement("span", { style: { fontSize: 10, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "『" + fDetAdd.old + "』を改名:") : null,
                  React.createElement(FastInput, {
                    type: "text",
                    value: fDetAdd.val || "",
                    onChange: function(v) { _detAddValRef.current = v; setFDetAdd(function(p) { return (p && p.tag === _dt && p.sec === _rk) ? Object.assign({}, p, { val: v }) : p; }); },
                    placeholder: fDetAdd.old != null ? "新しい名前" : "詳細名（例: 押し目前）",
                    style: { flex: 1, minWidth: 120, padding: "6px 9px", fontSize: 12, border: "1px solid #93C5FD", borderRadius: 6, background: "#fff", boxSizing: "border-box" }
                  }),
                  React.createElement("button", {
                    onClick: function() {
                      _fiFlushAll();
                      var _nm = (_detAddValRef.current || "").trim();
                      if (!_nm) return;
                      if (fDetAdd.old != null) {
                        // 改名: セクション別マスター＋過去記録(signal.sigDetail[このタグ]の同セクション)を一括変更＝分析のグループが割れない。③(f)は旧形式（文字列/フラット配列）の記録も追従（_elSigDetailRenameSig）。同名が既にあれば「統合」(dedupe) 2026-07-07g。
                        var _old = fDetAdd.old;
                        if (_nm !== _old) {
                          save(function(prev) {
                            var _curList = ((_sc.key === "p" || _sc.key === _elKitenKey(prev.custom, _dt)) && Array.isArray((prev.custom || {}).sigKitenList)) ? prev.custom.sigKitenList : (function() { var _cur = ((prev.custom || {}).sigDetails2 || {})[_dt]; if (_cur && typeof _cur === "object") return (_cur[_sc.key] || []); return (((prev.custom || {}).sigDetails || {})[_dt] || []); })();
                            var _rnL = _curList.map(function(x) { return x === _old ? _nm : x; });
                            var _c = _writeSec(prev, _sc.key, _rnL.filter(function(x, i) { return x && _rnL.indexOf(x) === i; }));
                            var _pCharts = prev.charts || {}, _nCharts = {};
                            Object.keys(_pCharts).forEach(function(ck) {
                              var cc = _pCharts[ck];
                              if (!cc || !Array.isArray(cc.signals)) { _nCharts[ck] = cc; return; }
                              var _ch = false;
                              var _isKt = _sc.key === "p" || _sc.key === _elKitenKey(prev.custom, _dt);
                              var sigs = cc.signals.map(function(s) { var _ns = _isKt ? _elKitenRenameSig(prev.custom, s, _old, _nm) : _elSigDetailRenameSig(s, _dt, _sc.key, _old, _nm); if (_ns !== s) _ch = true; return _ns; });
                              _nCharts[ck] = _ch ? Object.assign({}, cc, { signals: sigs }) : cc;
                            });
                            return Object.assign({}, prev, { custom: _c, charts: _nCharts });
                          });
                          setFSigDetail(function(prev) {
                            var _pe = prev[_dt]; if (!_pe) return prev;
                            var _e = _secClone(_pe);
                            if (_sc.multi) {   // 改名は両分足の段へ（マスター共通）2026-10-29h
                              var _hitR = false;
                              _rowTfs(_sc).forEach(function(tf) { var _kk = _sc.key + tf; if (_e[_kk].indexOf(_old) < 0) return; _hitR = true; var _nf = []; _e[_kk].forEach(function(x) { var _y = x === _old ? _nm : x; if (_nf.indexOf(_y) < 0) _nf.push(_y); }); _e[_kk] = _nf; });
                              if (!_hitR) return prev;
                            } else {
                              if (_e[_rk] !== _old) return prev;
                              _e[_rk] = _nm;
                            }
                            var _o = Object.assign({}, prev); _o[_dt] = _e; return _o;
                          });
                        }
                      } else {
                        if (_cands0.indexOf(_nm) < 0) save(function(prev) { return Object.assign({}, prev, { custom: _writeSec(prev, _sc.key, function(_l) { var _ar = _l.slice(); if (_ar.indexOf(_nm) < 0) _ar.push(_nm); return _ar; }) }); });
                        setFSigDetail(function(prev) {
                          var _o = Object.assign({}, prev);
                          var _pe = _o[_dt] || {};
                          var _e = _secClone(_pe);
                          if (_sc.multi) { if (_e[_rk].indexOf(_nm) < 0) _e[_rk].push(_nm); if (_sc.key === "p") _e[_rk] = _e[_rk].filter(function(x) { return x !== _EL_PASS_NONE; }); }
                          else _e[_rk] = _nm;
                          _o[_dt] = _e;
                          return _o;
                        });
                      }
                      _detAddValRef.current = "";
                      setFDetAdd(null);
                    },
                    style: { padding: "6px 14px", fontSize: 12, fontWeight: 700, background: "#0369A1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap" }
                  }, fDetAdd.old != null ? "変更" : "追加"),
                  React.createElement("button", {
                    onClick: function() { _detAddValRef.current = ""; setFDetAdd(null); },
                    style: { padding: "6px 10px", fontSize: 12, fontWeight: 700, background: "#fff", color: "#888", border: "1px solid #ddd", borderRadius: 6, cursor: "pointer" }
                  }, "✕")
                ) : null)), _bLineTfRows(_dt, _sc, _tf, _curArr));
                })
              ));
            };
            var _hasTf = _secsAll.some(function(sc) { return _rowTfs(sc).length > 1; });
            var _shared = _secsAll.map(function(sc, i) { return _rowTfs(sc).length > 1 ? null : _renderSec(sc, i); });
            if (!_hasTf) return _shared;
            var _caHead = React.createElement("div", { key: "cahead", style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", margin: "6px 0 2px", fontSize: 10 } },
              React.createElement("span", { style: { fontWeight: 800, color: "#9A3412" } }, "📈 チャート（CA）"),
              caLine.st === "loading" ? React.createElement("span", { style: { color: "#94A3B8" } }, "読み込み中…")
                : caLine.st === "ok" ? React.createElement("span", { style: { color: "#16A34A", fontWeight: 700 } }, "✓ 取り込み済み")
                : React.createElement("span", { style: { color: "#B45309" } }, "なし" + (caLine.msg ? "（" + caLine.msg + "）" : "") + "＝通過ラインは手で選びます"),
              React.createElement("button", { type: "button", onClick: function() { _snlLoad(fStock, fDate, custom, true).then(function(r) { setCaLine(r || { st: "none" }); if (r && r.st === "ok") { setTimeout(function() { _EL_TFS.forEach(function(tf) { if (!((fPassMan[_dt] || {})[tf])) { var _r2 = _snlPassAuto(r, tf, fTime, fLevelPrice, _kitenNamesOf(_dt, tf), ((fKitenAt || {})[_dt] || {})[tf], Array.isArray(custom.sigKitenList) ? custom.sigKitenList : []); if (_r2.ok) setFSigDetail(function(prev) { var e = _secClone(prev[_dt]); e["p" + tf] = _r2.names.slice(); var o = Object.assign({}, prev); o[_dt] = e; return o; }); } }); }, 0); } }); setCaLine({ st: "loading" }); },
                title: "CA のチャートを読み直して、通過ラインを自動計算し直します（✎ 手で直している分足は変えません）",
                style: { fontSize: 10, padding: "2px 8px", border: "1px solid #0EA5E9", borderRadius: 6, background: "#F0F9FF", color: "#0369A1", cursor: "pointer", fontWeight: 700 } }, "📥 チャートから取り込む"));
            var _panels = _EL_TFS.map(function(tf) {
              var _miss = _tfMissing(tf);
              return React.createElement("div", { key: "tfp" + tf, style: { margin: "6px 0 8px", padding: "6px 8px", border: "1px solid #FED7AA", borderRadius: 8, background: "#fff" } },
                React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: tf === "1" ? "#0369A1" : "#7C3AED", marginBottom: 4 } }, tf + "分足", _miss ? React.createElement("span", { style: { marginLeft: 5, fontSize: 9, color: "#DC2626" } }, "未") : null),
                (function() { var _se = _secsAll.map(function(sc, i) { return _rowTfs(sc).length > 1 ? React.createElement(React.Fragment, { key: "s" + sc.key + tf }, _renderSec(sc, i, tf)) : null; }); return _snlPanel(_dt, tf, _curSec, _se) || _se; })());
            });
            return _shared.concat([_caHead]).concat(_panels);
            })()
          );
        })
      ) : null,
      // ④ ライン併存ルール欄は廃止（2026-07-16）＝新規記録で〇にできない。過去の signal.lineCoexist は保存したまま（記録表のα値セル_elAlphaTypeCellの「併存」バッジで識別）。基本α自動1入力の効果も無効化（fLineCoexist stateはinitSigからそのまま保存＝過去値保持）。
      (function() {
        var _oc = {};
        _elCollectAllSignals(data).forEach(function(r) {
          var s = r && r.signal; if (!s) return;
          var ts = (s.tags && s.tags.length) ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : []);
          // ⚠️2026-09-28d 修正: 仮シグナルのタグは custom.provSignalTags にあって signalTags には無いので、
          //   ここで除外しないと「プール外の削除済みシグナル」に数えられ、一括除去で記録から消えてしまう（データ消失）。
          ts.forEach(function(t) { if (t && signalTags.indexOf(t) < 0 && !_isProvT(t)) _oc[t] = (_oc[t] || 0) + 1; });
        });
        var _ot = Object.keys(_oc);
        if (!_ot.length) return null;
        var _tot = 0; _ot.forEach(function(t) { _tot += _oc[t]; });
        return React.createElement("button", {
          onClick: function() {
            window._snConfirm("プールに無い『削除済みシグナル』を全記録から除去します：\n\n" + _ot.map(function(t) { return "・" + t + "（" + _oc[t] + "件）"; }).join("\n") + "\n\n戻せません。実行しますか？").then(function(_ok){ if(!_ok) return;
            var _set = {}; _ot.forEach(function(t) { _set[t] = 1; });
            save(function(prev) {
              var charts = Object.assign({}, prev.charts || {});
              Object.keys(charts).forEach(function(ck) {
                var cc = charts[ck]; if (!cc || !Array.isArray(cc.signals)) return;
                var ch = false;
                var sigs = cc.signals.map(function(s) {
                  if (!s) return s;
                  var up = Object.assign({}, s), c2 = false;
                  if (Array.isArray(s.tags)) { var nt = s.tags.filter(function(x) { return _set[x] !== 1; }); if (nt.length !== s.tags.length) { up.tags = nt; c2 = true; } }
                  if (s.tag && _set[s.tag] === 1) { up.tag = (up.tags && up.tags.length) ? up.tags[0] : ""; c2 = true; }
                  if (c2) ch = true;
                  return up;
                });
                if (ch) charts[ck] = Object.assign({}, cc, { signals: sigs });
              });
              return Object.assign({}, prev, { charts: charts });
            });
            setFTags(function(prev) { return prev.filter(function(x) { return _set[x] !== 1; }); });
            window._snAlert("削除済みシグナルを全記録から除去しました。");
            });
          },
          style: { marginBottom: 8, padding: "7px 11px", fontSize: 11, fontWeight: 700, color: "#B91C1C", background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: 6, cursor: "pointer", width: "100%", textAlign: "left" }
        }, "🧹 プール外の削除済みシグナル（" + _ot.length + "種・計" + _tot + "件）を全記録から一括除去");
      })(),
      fIsCustom && React.createElement(FastInput, {
        type: "text",
        value: fCustomText,
        onChange: function(v) { setFCustomText(v); },
        placeholder: "",
        style: Object.assign({}, I, { marginBottom: 6 })
      }),
      
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 14, marginBottom: 4 } },
        _vapInOs ? null : React.createElement("span", { style: { fontSize: 11, color: "#999", fontWeight: 700, letterSpacing: 1 } }, _vapMode ? "VAP値" : "α値")),
      // 2026-08-17c 説明文を実挙動へ追従。旧文は「（基本α or 応用α）＋浮き足加算＋RN加算」＝**2026-07-14g の浮き足専用α化より前の仕様**で、
      //   浮き足を基本/応用の上乗せとして説明していた。実際は _elBaseLevelAlpha が浮き足〇で0を返す＝基本α・応用αは合計に入らない（app-05:7191/7829も同じ排他）。
      //   浮き足の状態で出し分ける＝そのとき効いている式だけを見せる（両方書くと結局どちらが今なのか分からない）。
      _vapMode ? null : React.createElement("div", { style: { fontSize: 10, color: "#888", marginBottom: 6 } },
        (_showUki && fUkiUsed === "○")
          ? "合計α値（基準ライン比）＝ 浮き足加算 ＋ RN加算。⚠️浮き足〇のあいだは基本α・応用αを使わない（浮き足専用α）。"
          : "合計α値（基準ライン比）＝（基本α or 応用α）＋ RN加算。",
        "この合計αを基準ラインに足したものが最終EP。基本αの初期値＝詳細別→シグナル別→銘柄全体の順でデータ十分な推奨基本α（★の段）"),
      React.createElement.apply(React, ["div", { style: { display: "flex", flexDirection: "column", gap: 7, marginBottom: 8 } }].concat(_vapMode ? (_vapInOs ? [] : _vapBoxEls()) : [
        _showUki ? React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 } },
        (function() {
          // 浮き足加算（2026-07-14f α値セクションに復帰＝RN加算欄の上）。〇×→〇で底抜け前足とライン（水準線）を入力し差額（＝浮き値・ukiPrevBar/ukiVal）×採用加算率（推奨%・既定50%）で切捨て加算し合計α値へ上乗せ。データは従来どおりsignal.ukiUsed/ukiVal(+ukiPct)・alphaValへ畳み込み（保存/EP/損益/分析は不変）。
          // 底抜け前足の入力（価格・小数可・±1）。ライン＝水準線fLevelPrice（相互反映・下の_lvPriceBox）。差額＝浮き値はuseEffectでfUkiValへ。2026-07-21
          var _setPrev = function(val) { setFUkiPrev(_toHankakuDecimal(val)); };
          var _stepPrev = function(delta) { setFUkiPrev(function(prev) { var base = (prev !== "" && !isNaN(parseFloat(prev))) ? parseFloat(prev) : 0; var n = base + delta; if (n < 0) n = 0; return String(n); }); };
          var _fUkiDiffShown = (fUkiVal !== "" && !isNaN(Number(fUkiVal))) ? Number(fUkiVal) : 0;
          var _ukiOn = fUkiUsed === "○";
          var _setUkiPct = function(val) { var _v = _toHankakuNum(val); if (_v === "") { setFUkiPct(""); return; } var n = Number(_v); if (isNaN(n)) return; if (n > 100) n = 100; if (n < 0) n = 0; setFUkiPct(String(n)); };
          var _stepUkiPct = _elMkPctStepper(setFUkiPct);   // 手入力の↑↓: 空欄→50・以降±10（2026-07-14 共通化）
          var _recoAct = fUkiPct === "" || (_ukiReco.reco != null && Number(fUkiPct) === _ukiReco.reco);   // 推奨ピルがアクティブ（""=自動=推奨）
          var _runAct = _ukiReco.runnerUp != null && fUkiPct !== "" && Number(fUkiPct) === _ukiReco.runnerUp;
          var _custAct = !_recoAct && !_runAct;   // 手入力（推奨/次点いずれにも一致しない％）
          return React.createElement("div", {
            style: { display: "inline-flex", flexDirection: "column", alignItems: "flex-start", gap: 7, padding: "6px 10px", borderRadius: 6, background: "#F0FDF4", border: "1px solid #86EFAC", fontSize: 12 }
          },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },   // 1段目: 要/不要・浮き基本/応用 2026-07-21
              React.createElement("span", { style: { color: "#555", fontWeight: 600 } }, "＋浮き足加算"),
              React.createElement("div", { style: { display: "inline-flex", gap: 4 } },
                [["○", "○", "要", "#C0392B", "#FCEBEB"], ["×", "×", "不要", "#1E8449", "#EAF3DE"]].map(function(kv) {
                  var on = fUkiUsed === kv[0];
                  return React.createElement("button", { key: kv[0], type: "button",
                    onClick: function() { setFUkiUsed(kv[0]); },
                    title: kv[0] === "○" ? "前足の浮きがあった（底抜け前足とライン[基準ライン]を入力→差額×採用加算率[推奨%・既定50%]で加算・小数切捨て＝合計α値へ上乗せ）" : "浮きなし＝加算しない",
                    style: { padding: "2px 8px", fontSize: 12, fontWeight: on ? 800 : 600, border: on ? ("2px solid " + kv[3]) : "1px solid #ddd", background: on ? kv[4] : "#fff", color: on ? kv[3] : "#999", borderRadius: 5, cursor: "pointer", lineHeight: 1.3 } },
                    kv[1], React.createElement("span", { style: { fontSize: 9, marginLeft: 2, fontWeight: 600 } }, kv[2]));
                })
              ),
              _ukiOn ? React.createElement("div", { style: { display: "inline-flex", background: "#EFEBE4", borderRadius: 7, padding: 2, gap: 2 } },
                [["basic", "浮き基本", false], ["special", "浮き応用", true]].map(function(_uk) {
                  var _uon = fUkiSpecial === _uk[2];
                  return React.createElement("button", { key: _uk[0], type: "button", onClick: function() { setFUkiSpecial(_uk[2]); },
                    title: _uk[2] ? "浮き足応用＝大きめの加算率（根拠つき）で採用" : "浮き足基本＝通常の加算率で採用",
                    style: { padding: "3px 11px", fontSize: 11, fontWeight: _uon ? 800 : 600, borderRadius: 5, cursor: "pointer", border: "none", background: _uon ? "#fff" : "transparent", color: _uon ? "#15803D" : "#6B6459", boxShadow: _uon ? "0 1px 2px rgba(0,0,0,.1)" : "none" } }, _uk[1]);
                })) : null
            ),
            (_ukiOn && fUkiSpecial) ? React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 } },   // 2段目: 浮き足応用の根拠（浮き応用時のみ・トグルの真下）2026-07-21。マスターはcustom.specialReasonsを共有。
              React.createElement("span", { style: { fontSize: 10.5, fontWeight: 700, color: "#15803D" } }, "浮き足応用の根拠"),
              (function() {
                var _rm = (data && data.custom && Array.isArray(data.custom.specialReasons)) ? data.custom.specialReasons : _DEF_SPECIAL_REASONS;
                return _rm.map(function(_rn) {
                  var _on = (fUkiReasons || []).indexOf(_rn) >= 0;
                  return React.createElement("button", { key: _rn, type: "button", onClick: function() { setFUkiReasons(function(p) { var _a = (p || []).slice(); var _i = _a.indexOf(_rn); if (_i >= 0) _a.splice(_i, 1); else _a.push(_rn); return _a; }); },
                    style: { padding: "2px 9px", fontSize: 10.5, fontWeight: _on ? 800 : 600, borderRadius: 12, cursor: "pointer", border: _on ? "1.5px solid #15803D" : "1px solid #ddd", background: _on ? "#EAF3DE" : "#fff", color: _on ? "#15803D" : "#999", whiteSpace: "nowrap" } }, _rn);
                });
              })()) : null,
            _ukiOn ? React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },   // 3段目: 率（推奨%＋手入力）＋📊詳細表 2026-07-21
              React.createElement("span", { style: { fontSize: 10, color: "#94A3B8" } }, "率"),
              React.createElement("button", { type: "button", onClick: function() { setFUkiPct(""); }, title: "推奨加算率（全銘柄の浮き足〇記録" + (_ukiReco.n ? "・" + _ukiReco.n + "件" : "") + "から）。データ不足時は50%",
                style: { padding: "2px 7px", fontSize: 11, fontWeight: _recoAct ? 800 : 600, borderRadius: 5, cursor: "pointer", lineHeight: 1.3, whiteSpace: "nowrap", border: _recoAct ? "2px solid #15803D" : "1px solid #ddd", background: _recoAct ? "#EAF3DE" : "#fff", color: _recoAct ? "#15803D" : "#999" } },
                "推奨 " + (_ukiReco.reco != null ? _ukiReco.reco : 50) + "%"),
              _ukiReco.byBand ? React.createElement("span", { title: "この日のこの銘柄の株価帯（" + _ukiReco.bandLabel + "円）と同じ帯の記録" + _ukiReco.n + "件（銘柄横断）から算出。帯の記録が" + _EL_BASE_MIN_N + "件未満・帯不明・⚡固有材料日は全銘柄プールに戻ります",
                style: { fontSize: 9.5, fontWeight: 700, color: "#0369A1", background: "#E0F2FE", border: "1px solid #BAE6FD", borderRadius: 4, padding: "1px 5px", whiteSpace: "nowrap" } }, "💴 " + _ukiReco.bandLabel + "円") : null,
              (_ukiReco.runnerUp != null) ? React.createElement("button", { type: "button", onClick: function() { setFUkiPct(String(_ukiReco.runnerUp)); }, title: "次点の加算率",
                style: { padding: "2px 7px", fontSize: 11, fontWeight: _runAct ? 800 : 600, borderRadius: 5, cursor: "pointer", lineHeight: 1.3, whiteSpace: "nowrap", border: _runAct ? "2px solid #0369A1" : "1px solid #ddd", background: _runAct ? "#EFF6FF" : "#fff", color: _runAct ? "#0369A1" : "#999" } },
                "次点 " + _ukiReco.runnerUp + "%") : null,
              React.createElement("span", { style: { display: "inline-flex", alignItems: "center", border: _custAct ? "2px solid #B45309" : "1px solid #ddd", borderRadius: 5, overflow: "hidden", background: "#fff" } },
                React.createElement("input", { type: "text", inputMode: "numeric", value: _custAct ? fUkiPct : "", onChange: function(e) { _setUkiPct(e.target.value); }, placeholder: "50", style: { width: 42, padding: "2px 5px", fontSize: 11, fontWeight: 700, border: "none", outline: "none", background: "transparent", textAlign: "right", color: "#B45309" } }),
                React.createElement("span", { style: { fontSize: 10, color: "#94A3B8", paddingRight: 4 } }, "%"),
                _stepBtn(function() { _stepUkiPct(10); }, function() { _stepUkiPct(-10); })),
              React.createElement("button", { type: "button", onClick: function() { _setUkiTblOpen(true); }, title: "浮き足加算率の詳細データ表（全銘柄・前日まで＝推奨%と同母数）", style: { fontSize: 10, fontWeight: 700, color: "#15803D", background: "#fff", border: "1px solid #86EFAC", borderRadius: 5, padding: "2px 8px", cursor: "pointer", whiteSpace: "nowrap" } }, "📊 詳細表")
            ) : null,
            _ukiOn ? React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },   // 4段目: 底抜け前足−底抜けライン＋浮き○円→＋×円 2026-07-21（底抜け前足はグレー＝底抜けラインに統一）
              React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 3 } },
                React.createElement("span", { style: { fontSize: 11, color: "#64748B", fontWeight: 700 } }, "底抜け前足"),
                React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #CBD5E1", borderRadius: 4, overflow: "hidden" } },
                  React.createElement("input", {
                    type: "text", inputMode: "decimal",
                    value: fUkiPrev,
                    onChange: function(e) { _setPrev(e.target.value); },
                    placeholder: "—",
                    style: { padding: "3px 6px", fontSize: 13, fontWeight: 800, color: "#334155", border: "none", outline: "none", background: "#fff", width: 60, textAlign: "right", boxSizing: "border-box" }
                  }),
                  _stepBtn(function() { _stepPrev(1); }, function() { _stepPrev(-1); })
                )
              ),
              React.createElement("span", { style: { fontSize: 13, color: "#94A3B8", fontWeight: 700 } }, "−"),
              _lvPriceBox("lv_uki", "底抜けライン"),
              React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: "#15803D", whiteSpace: "nowrap", background: "#EAF3DE", borderRadius: 5, padding: "3px 9px" } }, "浮き " + _fUkiDiffShown + "円"),
              React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#15803D", whiteSpace: "nowrap" } }, "→ ＋" + _fUkiAdd + "円")
            ) : null
          );
        })(),
        _ukiTblOpen ? React.createElement("div", { onClick: function() { _setUkiTblOpen(false); }, style: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", zIndex: 10001, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 16, overflowY: "auto" } }, React.createElement("div", { onClick: function(e) { e.stopPropagation(); }, style: { background: "#fff", borderRadius: 10, padding: 14, maxWidth: 760, width: "100%", maxHeight: "88vh", overflowY: "auto" } }, React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8 } }, React.createElement("span", { style: { fontSize: 12.5, fontWeight: 800, color: "#15803D" } }, "⚡ " + (fUkiSpecial ? "浮き足応用" : "浮き足基本") + "加算 詳細データ（円・全銘柄・前日まで）"), React.createElement("button", { type: "button", onClick: function() { _setUkiTblOpen(false); }, style: { fontSize: 12, fontWeight: 700, border: "1px solid #ddd", borderRadius: 6, background: "#f5f4f0", padding: "4px 10px", cursor: "pointer", whiteSpace: "nowrap" } }, "閉じる")), React.createElement("div", { style: { fontSize: 9, color: "#94A3B8", marginBottom: 6 } }, "浮き足の加算を固定X円（0〜20円）に振り直すと想定損益が良かったか。★＝スコア最大の浮き足α値＝" + (fUkiSpecial ? "浮き足応用" : "浮き足基本") + "の記録が母数（全銘柄・前日まで）。"), _elUkiPctBoardScoped(_elCollectAllSignals(data).filter(function(r) { return r && (!fDate || r.date < fDate); }), function(r) { return _elAlphaInfo(r, data); }, fUkiSpecial ? "special" : "basic", fUkiSpecial ? fUkiReasons : null, _buildHolidayDateSet(data.trades, (data.custom || {}).eventCategories)))) : null) : null,
      (fUkiUsed !== "○") ? React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
        React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#64748B" } }, "採用α値"),
        React.createElement("div", { style: { display: "inline-flex", background: "#EFEBE4", borderRadius: 9, padding: 3, gap: 3 } },
          [["base", "基本α", "#0369A1"], ["special", "応用α", "#9A3412"]].map(function(_kk) {
            var _on = fAlphaKind === _kk[0];
            return React.createElement("button", { key: _kk[0], type: "button",
              onClick: function() { setFAlphaKind(_kk[0]); if (_kk[0] === "special" && fSpecialAlpha === "" && _spDefault != null) setFSpecialAlpha(String(_spDefault)); },
              title: _kk[0] === "base" ? "通常はこちら＝基本α値を採用" : "応用α値を採用",
              style: { padding: "6px 16px", fontSize: 13, fontWeight: 800, borderRadius: 7, cursor: "pointer", border: "none", background: _on ? "#fff" : "transparent", color: _on ? _kk[2] : "#6B6459", boxShadow: _on ? "0 1px 3px rgba(0,0,0,.12)" : "none" } }, _kk[1]);
          }))) : null,
      (fUkiUsed !== "○" && fAlphaKind === "base") ? React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 } },
      (function() {
        var _setBA = function(val) { _baTouchedRef.current = true; var _v = _toHankakuNum(val); if (_v === "") { setFBaseAlpha(""); return; } var n = Number(_v); if (isNaN(n)) return; if (n > 50) n = 50; if (n < 0) n = 0; setFBaseAlpha(String(n)); };
        var _stepBA = function(delta) { _baTouchedRef.current = true; setFBaseAlpha(function(prev) { var base = (prev !== "" && !isNaN(Number(prev))) ? Number(prev) : (_baDefault != null ? _baDefault : 0); var n = base + delta; if (n > 50) n = 50; if (n < 0) n = 0; return String(n); }); };
        return React.createElement("div", {
          style: { display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 6, background: "#F0F9FF", border: "1px solid #BAE6FD", fontSize: 12 }
        },
          React.createElement("span", { style: { color: "#555", fontWeight: 600 } }, "基本α値"),
          React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #BAE6FD", borderRadius: 4, overflow: "hidden" } },
            React.createElement("input", {
              type: "text", inputMode: "numeric", min: "0", max: "50", step: "1",
              value: fBaseAlpha !== "" ? fBaseAlpha : ((!isEdit && _baDefault != null) ? String(_baDefault) : ""),
              onChange: function(e) { _setBA(e.target.value); },
              placeholder: "ー",
              style: { padding: "3px 6px", fontSize: 13, fontWeight: 800, color: "#0C4A6E", border: "none", outline: "none", background: "#fff", width: 56, textAlign: "right", boxSizing: "border-box" }
            }),
            _stepBtn(function() { _stepBA(1); }, function() { _stepBA(-1); })
          ),
          React.createElement("span", { style: { fontSize: 12, color: "#64748B" } }, "円"),
          (!isEdit && _dayBaseA != null) ? React.createElement("span", { style: { fontSize: 9.5, fontWeight: 700, color: "#0369A1", background: "#E0F2FE", borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" } }, "本日の採用α値") : null
        );
      })()) : null,
      (function() {
        // 推奨α値サマリー（2026-07-13 レイアウト刷新・ユーザー要望「数値が多すぎる」）: 第1＝推奨基本α値・推奨応用α値。その下に括弧で直近件数窓の参考（25/50/100件）。基本α窓＝_refBaseAlpha.wN.alpha／応用α窓＝同wN.add.alpha（同じ窓の応用pick）。
        var _winStr = function(w, sp) { if (!w) return "—"; if (sp) { return (w.add && w.add.alpha != null) ? (w.add.alpha + "円") : "—"; } return (w.alpha != null) ? (w.alpha + "円" + (w.ok ? "" : "（仮）")) : "—"; };
        var _rb = _refBaseAlpha;
        var _line = function(sp) { return "（直近期間別参考　25件：" + _winStr(_rb && _rb.w1, sp) + "　50件：" + _winStr(_rb && _rb.m1, sp) + "　100件：" + _winStr(_rb && _rb.m3, sp) + "）"; };
        var _sub = { fontSize: 10, color: "#94A3B8", fontWeight: 600, marginLeft: 2, marginBottom: 3 };
        var _rowFlex = { display: "flex", alignItems: "baseline", gap: 4, flexWrap: "wrap" };
        var _tblBtn = function(kind, color, bd) { return React.createElement("button", { type: "button", onClick: function() { _setAlTblScope("all"); _setAlTblPool("band"); _setAlTblSince(false); _setAlTblModal(kind); }, title: "詳細データ表を表示（株価帯別／銘柄別・全体／この記録のシグナル・全期間／6/29以降のみ を閲覧）", style: { marginLeft: "auto", alignSelf: "center", fontSize: 10, fontWeight: 700, color: color, background: "#fff", border: "1px solid " + bd, borderRadius: 5, padding: "2px 8px", cursor: "pointer", whiteSpace: "nowrap" } }, "📊 詳細表"); };
        // 詳細表ポップアップ（2026-07-14c→2026-07-23 株価帯別トグル追加）: 最上段＝母数種類トグル（💴株価帯別／🏷銘柄別・既定=株価帯別）。銘柄別のときだけ下段に既存の全体／この記録のシグナルのサブトグルを出す。帯不明/材料日は帯プール無し→銘柄別へ自動フォールバック（閲覧のみ）。
        var _alPrimaryTag = (fTags && fTags.length) ? fTags[0] : null;   // トグル「この記録のシグナル」＝最初のタグ 2026-07-14c
        // 株価帯別プール（app-04の_ElDayAlphaPairと同一ロジック＝この銘柄の本日の帯と同じ帯だった全記録・銘柄横断・前日まで・データ算入。頻度分母は帯基準_pbBandBizDays）2026-07-23
        var _alBandInfo = _pbDayBandOf(data, fStock, fDate);
        var _alBandIdx = (_alBandInfo && !_alBandInfo.material && _alBandInfo.idx != null) ? _alBandInfo.idx : null;
        var _alBandPool = _alBandIdx != null ? _pbBandPoolFor(data, _alBandIdx, fDate) : [];
        var _alBandOk = _alBandPool.length > 0;
        // ⚠️_alBandOk（帯プールが使えるか＝銘柄別への自動フォールバック判定）は**絞る前の帯プール**で決める。
        //   絞った結果0件になっただけで銘柄別へ飛ばすと、トグルを押した覚えがないのに母数が変わって見える。0件は0件と出す。
        var _alUseBand = (_alTblPool === "band") && _alBandOk;
        var _alBandLbl = _alBandIdx != null ? _pbBandLabel(_alBandIdx, _alBandInfo.bounds) : null;
        // 6/29以降フィルタ 2026-08-12c。境界の正本は app-06 の _elIsOldRule（_EL_RULE_SINCE=2026-06-29）＝ここで日付比較を再実装しない。
        var _alSinceCut = function(rs) { return _alTblSince ? (rs || []).filter(function(r) { return r && !_elIsOldRule(r.date); }) : (rs || []); };
        var _alBandPoolF = _alSinceCut(_alBandPool);
        var _alBandSpan = _alUseBand ? _pbBandBizDays(data, _alBandIdx, _alBandPoolF, _alTblHoli) : undefined;   // 帯選択時のみ頻度分母を帯基準に（銘柄別時はundefined＝記録スパン）。絞ったら分母も絞った母数で数える＝頻度列がずれない
        var _alScopeRecs = _alUseBand ? _alBandPoolF : _alSinceCut(_baRecsForScope(_alTblScope));
        var _alScopeLabel = (_alTblScope === "all") ? "全体（全シグナル）" : ("「" + _alTblScope + "」");
        var _alPoolBtn = function(k, lbl, dis) {
          var on = (k === "band") ? _alUseBand : !_alUseBand;
          return React.createElement("button", { type: "button", disabled: dis, onClick: function() { if (!dis) _setAlTblPool(k); },
            style: { padding: "3px 11px", fontSize: 10.5, fontWeight: 700, borderRadius: 12, cursor: dis ? "default" : "pointer", whiteSpace: "nowrap", opacity: dis ? 0.4 : 1, minHeight: IS_TOUCH ? 28 : 22,
              border: "1px solid " + (on ? "#0369A1" : "#E0DAD1"), background: on ? "#0369A1" : "#fff", color: on ? "#fff" : "#6B6459" } }, lbl);
        };
        var _alPoolToggle = React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
          _alPoolBtn("band", "💴 株価帯別" + (_alBandLbl ? "（" + _alBandLbl + "）" : ""), !_alBandOk),
          _alPoolBtn("stock", "🏷 銘柄別（" + (fStock || "—") + "）", false));
        var _scopeBtnStyle = function(on) { return { padding: "4px 12px", fontSize: 11, fontWeight: 800, borderRadius: 6, cursor: "pointer", border: "none", background: on ? "#fff" : "transparent", color: on ? "#0369A1" : "#6B6459", boxShadow: on ? "0 1px 3px rgba(0,0,0,.12)" : "none" }; };
        var _scopeToggle = (!_alUseBand) ? React.createElement("div", { style: { display: "inline-flex", background: "#EFEBE4", borderRadius: 8, padding: 3, gap: 3, flexWrap: "wrap" } },
          React.createElement("button", { key: "__all", type: "button", onClick: function() { _setAlTblScope("all"); }, style: _scopeBtnStyle(_alTblScope === "all") }, "全体"),
          _alPrimaryTag ? React.createElement("button", { key: "__sig", type: "button", onClick: function() { _setAlTblScope(_alPrimaryTag); }, style: _scopeBtnStyle(_alTblScope === _alPrimaryTag) }, "この記録のシグナル") : null) : null;
        // ラベルの日付も境界の単一源(_EL_RULE_SINCE)から作る＝境界を動かしたときに文言だけ取り残されないように。ゼロ埋めは落とす（6/29であって06/29ではない）。
        var _alSinceMD = (+_EL_RULE_SINCE.slice(5, 7)) + "/" + (+_EL_RULE_SINCE.slice(8, 10));
        var _alPeriodLbl = _alTblSince ? (_alSinceMD + "以降のみ") : "全期間";
        var _alNote = (_alUseBand ? ("同じ帯だった全銘柄・前日まで・" + _alScopeRecs.length + "件")
          : ((_alTblPool === "band" && !_alBandOk) ? (_alBandIdx == null ? "この日は株価帯が未判定/材料日のため銘柄別で表示" : ("株価帯" + (_alBandLbl || "") + "の前日までの記録が0件のため銘柄別で表示"))
            : ("この銘柄・" + _alScopeLabel + "・前日まで" + (_alTblSince ? "" : "全期間"))))
          + (_alTblSince ? "・" + _alSinceMD + "以降のみ（" + _alScopeRecs.length + "件）" : "");
        // 期間トグル 2026-08-12c。記録帳の期間ピッカーの「6/29以降」プリセットと同じ境界（_elIsOldRule）を、この閲覧ポップアップにも出す。
        var _alSinceBtn = function(on, lbl) {
          return React.createElement("button", { type: "button", onClick: function() { _setAlTblSince(on); },
            style: { padding: "3px 11px", fontSize: 10.5, fontWeight: 700, borderRadius: 12, cursor: "pointer", whiteSpace: "nowrap", minHeight: IS_TOUCH ? 28 : 22,
              border: "1px solid " + (_alTblSince === on ? "#0F766E" : "#E0DAD1"), background: _alTblSince === on ? "#0F766E" : "#fff", color: _alTblSince === on ? "#fff" : "#6B6459" } }, lbl);
        };
        var _alSinceToggle = React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
          _alSinceBtn(false, "全期間"), _alSinceBtn(true, "🗓 " + _alSinceMD + "以降のみ"));
        // 絞っている間の注意。★推奨は母数から計算し直すので、フォームに自動入力された基本α（前日まで全期間で算出）とは一致しなくなる。
        var _alSinceWarn = _alTblSince ? React.createElement("div", { style: { fontSize: 9.5, fontWeight: 700, color: "#B91C1C", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 5, padding: "4px 7px", marginBottom: 6 } },
          "⚠ " + _alSinceMD + "以降だけで★推奨を計算し直しています。フォームに自動入力された基本α（前日まで全期間で算出）とは一致しません（この表は閲覧のみなので、フォームの値は変わりません）") : null;
        var _modalEl = _alTblModal ? React.createElement("div", { onClick: function() { _setAlTblModal(null); }, style: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", zIndex: 10001, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 16, overflowY: "auto" } },
          React.createElement("div", { onClick: function(e) { e.stopPropagation(); }, style: { background: "#fff", borderRadius: 10, padding: 14, maxWidth: 760, width: "100%", maxHeight: "88vh", overflowY: "auto" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8 } },
              React.createElement("span", { style: { fontSize: 12.5, fontWeight: 800, color: _alTblModal === "base" ? "#0369A1" : "#9A3412" } }, (_alTblModal === "base" ? "🔬 推奨基本α 詳細データ" : "🔬 推奨応用α 詳細データ") + (_alUseBand ? ("（株価帯別" + (_alBandLbl ? "・" + _alBandLbl : "") + "・銘柄横断・前日まで・" + _alPeriodLbl + "）") : ("（" + (fStock || "—") + "・前日まで・" + _alPeriodLbl + "）"))),
              React.createElement("button", { type: "button", onClick: function() { _setAlTblModal(null); }, style: { fontSize: 12, fontWeight: 700, border: "1px solid #ddd", borderRadius: 6, background: "#f5f4f0", padding: "4px 10px", cursor: "pointer", whiteSpace: "nowrap" } }, "閉じる")),
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 } },
              React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#64748B" } }, "母数"),
              _alPoolToggle,
              _scopeToggle),
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 } },
              React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#64748B" } }, "期間"),
              _alSinceToggle),
            React.createElement("div", { style: { fontSize: 9, color: "#94A3B8", marginBottom: 6 } }, "記録帳の分析と同じ表。母数＝" + _alNote + "（閲覧のみ）"),
            _alSinceWarn,
            _alScopeRecs.length
              ? (_alTblModal === "base"
                  ? _elBaseAlphaDetailV2(_alScopeRecs, function(r) { return _elAlphaInfo(r, data); }, _alTblHoli, undefined, undefined, _alBandSpan)
                  : _elTotalAlphaSectionV2(_alScopeRecs, function(r) { return _elAlphaInfo(r, data); }, _alTblHoli, undefined, undefined, _alBandSpan))
              : React.createElement("div", { style: { fontSize: 11, color: "#94A3B8", padding: "10px 0" } }, "この母数の記録がまだありません"))) : null;
        // 母数のワンクリック切替（2026-07-14d ユーザー要望）: 選択式を廃止し、全体⇄この記録のシグナル（先頭タグ）をボタン1つでトグル。全体表示中はシグナル名ボタン（押すとシグナルへ）／シグナル表示中は「全体」ボタン（押すと全体へ）。ボタンのラベル＝切り替え先。シグナル未選択（fTags空）なら非表示。
        var _headPrimaryTag = (fTags && fTags.length) ? fTags[0] : null;
        var _headScopeSel = _headPrimaryTag ? React.createElement("button", { type: "button",
            onClick: function() { _applyBaScope(_baScope === "all" ? _headPrimaryTag : "all"); },
            title: (_baScope === "all") ? ("タップでこの記録のシグナル「" + _headPrimaryTag + "」の推奨に切替") : "タップで銘柄全体の推奨に切替",
            style: { fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 5, border: "1px solid #93C5FD", background: "#F8FAFF", color: "#0369A1", cursor: "pointer", whiteSpace: "nowrap" } },
            (_baScope === "all") ? ("「" + _headPrimaryTag + "」で見る") : "全体で見る") : null;
        var _toAllBtn = null;   // 全体復帰は上のトグルに統合 2026-07-14d
        // 基本α選択時のみ推奨基本α値サマリーを表示（応用α選択時は非表示・応用サマリーは応用入力の下に別途表示）2026-07-14c。モーダルは常時（どちらの📊詳細表からも開く）。
        return React.createElement(React.Fragment, null,
          (fUkiUsed !== "○" && fAlphaKind === "base") ? React.createElement("div", { title: "推奨基本α値＝選んだ母数（既定=銘柄全体／各シグナル）の推奨基本α。母数プルダウンで切替、詳細表で閲覧。", style: { fontSize: 13, color: "#334155", lineHeight: 1.3, margin: "0 0 4px" } },
            React.createElement("div", { style: _rowFlex },
              React.createElement("span", { style: { fontWeight: 700, color: "#0369A1" } }, "推奨基本α値 "),
              _autoBaseA != null ? React.createElement("span", { style: { fontSize: 16, fontWeight: 800, color: "#0369A1" } }, _autoBaseA + "円") : ((_baActive && _baActive.status === "nomin") ? React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: "#0369A1" } }, "ー（条件適合無し）") : React.createElement("span", { style: { color: "#aaa", fontWeight: 700 } }, "—")),
              React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#0369A1", background: "#E0F2FE", borderRadius: 4, padding: "1px 7px", whiteSpace: "nowrap" }, title: "EPナビ/日別ページで設定した『本日の採用α値』。基本α入力欄の初期値になります（未設定は「ー」）" }, "その日の採用α値 " + (_dayBaseA != null ? (_dayBaseA + "円") : "ー")),
              _headScopeSel,
              _toAllBtn,
              _tblBtn("base", "#0369A1", "#93C5FD")),
            (_baScope === "all") ? React.createElement("div", { style: _sub }, _line(false)) : null) : null,
          _modalEl);
      })(),
      (fUkiUsed !== "○" && fAlphaKind === "special") ? React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 } },
      (function() {
        var _setSA = function(val) { var _v = _toHankakuNum(val); if (_v === "") { setFSpecialAlpha(""); return; } var n = Number(_v); if (isNaN(n)) return; if (n > 50) n = 50; if (n < 0) n = 0; setFSpecialAlpha(String(n)); };
        var _stepSA = function(delta) { setFSpecialAlpha(function(prev) { var base = (prev !== "" && !isNaN(Number(prev))) ? Number(prev) : (_spDefault != null ? _spDefault : 0); var n = base + delta; if (n > 50) n = 50; if (n < 0) n = 0; return String(n); }); };
        return React.createElement("div", {
          style: { display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 6, background: "#FFF7ED", border: "1px solid #FED7AA", fontSize: 12 }
        },
          React.createElement("span", { style: { color: "#9A3412", fontWeight: 700 } }, "応用α値"),
          React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #FED7AA", borderRadius: 4, overflow: "hidden" } },
            React.createElement("input", {
              type: "text", inputMode: "numeric", min: "0", max: "50", step: "1",
              value: fSpecialAlpha !== "" ? fSpecialAlpha : ((!isEdit && _spDefault != null) ? String(_spDefault) : ""),
              onChange: function(e) { _setSA(e.target.value); },
              placeholder: "ー",
              style: { padding: "3px 6px", fontSize: 13, fontWeight: 800, color: "#92400E", border: "none", outline: "none", background: "#fff", width: 56, textAlign: "right", boxSizing: "border-box" }
            }),
            _stepBtn(function() { _stepSA(1); }, function() { _stepSA(-1); })
          ),
          React.createElement("span", { style: { fontSize: 12, color: "#64748B" } }, "円"),
          (!isEdit && _daySpecialA != null) ? React.createElement("span", { style: { fontSize: 9.5, fontWeight: 700, color: "#9A3412", background: "#FFEDD5", borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" } }, "本日の採用応用α値") : null
        );
      })()) : null,
      (fUkiUsed !== "○" && fAlphaKind === "special") ? (function() {
        // 推奨応用α値サマリー（応用α入力の下・2026-07-14c 基本αと[入力]→[推奨]の順を統一）。詳細表📊は state 駆動でモーダルを開く。
        var _sub = { fontSize: 10, color: "#94A3B8", fontWeight: 600, marginLeft: 2, marginBottom: 3 };
        var _rowFlex = { display: "flex", alignItems: "baseline", gap: 4, flexWrap: "wrap" };
        var _rb = _refBaseAlpha;
        var _winStr = function(w) { return (w && w.add && w.add.alpha != null) ? (w.add.alpha + "円") : "—"; };
        var _line = "（直近期間別参考　25件：" + _winStr(_rb && _rb.w1) + "　50件：" + _winStr(_rb && _rb.m1) + "　100件：" + _winStr(_rb && _rb.m3) + "）";
        var _spPrimaryTag = (fTags && fTags.length) ? fTags[0] : null;   // トグル対象＝この記録のシグナル（先頭タグ）＝基本αの_headPrimaryTagと対称 2026-07-14f
        var _spScopeSel = _spPrimaryTag ? React.createElement("button", { type: "button",
            onClick: function() { _applySpScope(_spScope === "all" ? _spPrimaryTag : "all"); },
            title: (_spScope === "all") ? ("タップでこの記録のシグナル「" + _spPrimaryTag + "」の推奨に切替") : "タップで銘柄全体の推奨に切替",
            style: { fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 5, border: "1px solid #FDBA74", background: "#FFF7ED", color: "#9A3412", cursor: "pointer", whiteSpace: "nowrap" } },
            (_spScope === "all") ? ("「" + _spPrimaryTag + "」で見る") : "全体で見る") : null;
        return React.createElement("div", { style: { fontSize: 13, color: "#334155", lineHeight: 1.3, margin: "2px 0 4px" } },
          React.createElement("div", { style: _rowFlex },
            React.createElement("span", { style: { fontWeight: 700, color: "#9A3412" } }, "推奨応用α値 "),
            _refSpecialA != null ? React.createElement("span", { style: { fontSize: 16, fontWeight: 800, color: "#9A3412" } }, _refSpecialA + "円") : ((_refSpecial && _refSpecial.status === "nomin") ? React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: "#9A3412" } }, "ー（条件適合無し）") : React.createElement("span", { style: { color: "#aaa", fontWeight: 700 } }, "—")),
            React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#9A3412", background: "#FFEDD5", borderRadius: 4, padding: "1px 7px", whiteSpace: "nowrap" }, title: "EPナビ/日別ページで設定した『本日の採用応用α値』。応用α入力欄の初期値になります（未設定は「ー」）" }, "その日の採用α値 " + (_daySpecialA != null ? (_daySpecialA + "円") : "ー")),
            _spScopeSel,
            React.createElement("button", { type: "button", onClick: function() { _setAlTblScope("all"); _setAlTblPool("band"); _setAlTblModal("special"); }, title: "詳細データ表を表示（株価帯別／銘柄別・全体／この記録のシグナルを閲覧）", style: { marginLeft: "auto", alignSelf: "center", fontSize: 10, fontWeight: 700, color: "#9A3412", background: "#fff", border: "1px solid #FDBA74", borderRadius: 5, padding: "2px 8px", cursor: "pointer", whiteSpace: "nowrap" } }, "📊 詳細表")),
          (_spScope === "all") ? React.createElement("div", { style: _sub }, _line) : null);
      })() : null,
      (fUkiUsed !== "○" && fAlphaKind === "special") ? (function() {
        var _reasonsM = (data && data.custom && Array.isArray(data.custom.specialReasons)) ? data.custom.specialReasons : _DEF_SPECIAL_REASONS;
        var _reasons = (fRsnOrder && fRsnOrder.list) ? fRsnOrder.list : _reasonsM;   // ドラッグ中は並びプレビュー（2026-07-06e）
        var _addR = function(nm) {
          nm = (nm || "").trim(); if (!nm) return;
          save(function(prev) {
            var cur = (prev.custom && Array.isArray(prev.custom.specialReasons)) ? prev.custom.specialReasons : _DEF_SPECIAL_REASONS.slice();
            if (cur.indexOf(nm) >= 0) return prev;
            return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { specialReasons: cur.concat([nm]) }) });
          });
        };
        var _delR = function(nm) {
          save(function(prev) {
            var cur = (prev.custom && Array.isArray(prev.custom.specialReasons)) ? prev.custom.specialReasons : _DEF_SPECIAL_REASONS.slice();
            return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { specialReasons: cur.filter(function(x) { return x !== nm; }) }) });
          });
          if (fAddReasons.indexOf(nm) >= 0) setFAddReasons(fAddReasons.filter(function(x) { return x !== nm; }));
        };
        // 根拠選択肢の改名: マスター(specialReasons)の名前を変更し、過去記録(全charts.signalsのspecialReasons[]・旧addAlphaReason文字列)も一括追従。2026-06-23。
        var _renameR = function(oldNm, newNm) {
          newNm = (newNm || "").trim();
          if (!newNm || newNm === oldNm) return;
          save(function(prev) {
            var cur = (prev.custom && Array.isArray(prev.custom.specialReasons)) ? prev.custom.specialReasons : _DEF_SPECIAL_REASONS.slice();
            // 既存名への改名も「統合」(dedupe) 2026-07-07g（旧: 同名ありは何もしない）
            var _rnM = cur.map(function(x) { return x === oldNm ? newNm : x; });
            var newMaster = _rnM.filter(function(x, i) { return x && _rnM.indexOf(x) === i; });
            var charts = prev.charts || {}, newCharts = {};
            Object.keys(charts).forEach(function(ck) {
              var c = charts[ck];
              if (!c || !Array.isArray(c.signals)) { newCharts[ck] = c; return; }
              var changed = false;
              var sigs = c.signals.map(function(s) {
                if (!s) return s;
                var ns = s, hit = false;
                if (Array.isArray(s.specialReasons) && s.specialReasons.indexOf(oldNm) >= 0) {
                  var _rl = s.specialReasons.map(function(x) { return x === oldNm ? newNm : x; });
                  ns = Object.assign({}, ns, { specialReasons: _rl.filter(function(x, i) { return x && _rl.indexOf(x) === i; }) }); hit = true;
                }
                if (s.addAlphaReason === oldNm) { ns = Object.assign({}, ns, { addAlphaReason: newNm }); hit = true; }
                if (hit) changed = true;
                return ns;
              });
              newCharts[ck] = changed ? Object.assign({}, c, { signals: sigs }) : c;
            });
            return Object.assign({}, prev, {
              custom: Object.assign({}, prev.custom || {}, { specialReasons: newMaster }),
              charts: newCharts
            });
          });
          if (fAddReasons.indexOf(oldNm) >= 0) setFAddReasons(fAddReasons.map(function(x) { return x === oldNm ? newNm : x; }));
        };
        var _optBtn = function(label, sel, onClick, color) {
          return React.createElement("button", { type: "button", onClick: onClick,
            style: { padding: "3px 9px", fontSize: 11, fontWeight: sel ? 800 : 600, border: sel ? ("2px solid " + color) : "1px solid #ddd", background: sel ? "#FFF7ED" : "#fff", color: sel ? color : "#666", borderRadius: 5, cursor: "pointer", lineHeight: 1.3 } }, label);
        };
        return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, padding: "2px 0 0 2px" } },
          React.createElement("div", { style: { fontSize: 10, color: "#888", fontWeight: 600 } }, "根拠（応用αを使う理由・複数選択可）"),
          React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4 } },
            _reasons.map(function(rsn) {
              var on = fAddReasons.indexOf(rsn) >= 0;
              var _rDragSt = _rsnDragRef.current;
              var _rDragging = !!(_rDragSt && _rDragSt.started && _rDragSt.name === rsn);
              return React.createElement("span", { key: rsn, "data-rsn": rsn,
                onPointerDown: function(e) {
                  // setPointerCaptureはドラッグ開始時（下のpointermove）まで呼ばない＝タップ時にclickがretargetされ内側buttonのonClick（選択）が発火しない不具合の回避 2026-07-06g。
                  _rsnDragRef.current = { name: rsn, sx: e.clientX, sy: e.clientY, started: false, list: null };
                },
                onPointerMove: function(e) {
                  var d = _rsnDragRef.current;
                  if (!d || d.name !== rsn) return;
                  if (!d.started) {
                    if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 7) return;
                    d.started = true;
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e0) {}
                    d.list = _reasonsM.slice();
                    _rsnMovedRef.current = true;
                    setFRsnOrder({ list: d.list.slice() });
                    return;
                  }
                  var el = document.elementFromPoint(e.clientX, e.clientY);
                  var chip = (el && el.closest) ? el.closest("[data-rsn]") : null;
                  if (!chip) return;
                  var over = chip.getAttribute("data-rsn");
                  if (!over || over === d.name) return;
                  var lst = d.list.slice();
                  var fi = lst.indexOf(d.name), ti = lst.indexOf(over);
                  if (fi < 0 || ti < 0 || fi === ti) return;
                  lst.splice(fi, 1); lst.splice(ti, 0, d.name);
                  d.list = lst;
                  setFRsnOrder({ list: lst.slice() });
                },
                onPointerUp: function() {
                  var d = _rsnDragRef.current;
                  _rsnDragRef.current = null;
                  if (d && d.started && d.list) {
                    var _fin = d.list.slice();
                    save(function(prev) { return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { specialReasons: _fin }) }); });
                    setTimeout(function() { _rsnMovedRef.current = false; }, 0);
                  }
                  setFRsnOrder(null);
                },
                onPointerCancel: function() { _rsnDragRef.current = null; _rsnMovedRef.current = false; setFRsnOrder(null); },
                style: { display: "inline-flex", alignItems: "center", gap: 1, touchAction: "none",
                  boxShadow: _rDragging ? "0 2px 8px rgba(0,0,0,0.3)" : null,
                  transform: _rDragging ? "scale(1.06)" : null,
                  opacity: _rDragging ? 0.9 : null } },
                _optBtn(rsn, on, function() { if (_rsnMovedRef.current) { _rsnMovedRef.current = false; return; } setFAddReasons(on ? fAddReasons.filter(function(x) { return x !== rsn; }) : fAddReasons.concat([rsn])); }, "#9A3412"),
                fReasonMgr ? React.createElement(React.Fragment, null,
                  React.createElement("button", { type: "button", title: "この選択肢の名前を変更（過去の記録の根拠名も一括変更）", onClick: function() { if (_rsnMovedRef.current) { _rsnMovedRef.current = false; return; } _rsnValRef.current = rsn; setFRsnInput({ old: rsn, val: rsn }); }, style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #93C5FD", background: "#EFF6FF", color: "#1D4ED8", borderRadius: 4, cursor: "pointer" } }, "✎"),
                  React.createElement("button", { type: "button", title: "この選択肢を削除", onClick: function() { if (_rsnMovedRef.current) { _rsnMovedRef.current = false; return; } setFRsnInput(null); _delR(rsn); }, style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", borderRadius: 4, cursor: "pointer" } }, "×")
                ) : null);
            }),
            _optBtn("その他", fOtherOn, function() { setFOtherOn(!fOtherOn); }, "#0369A1"),
            (function() {
              var _rAddOpen = !!(fRsnInput && fRsnInput.old == null);
              return React.createElement("button", { type: "button", title: "根拠の選択肢を追加（その場で入力）", onClick: function() {
                if (_rAddOpen) { setFRsnInput(null); return; }
                _rsnValRef.current = "";
                setFRsnInput({ val: "" });
              }, style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, border: _rAddOpen ? "1px solid #0369A1" : "1px solid #ddd", background: _rAddOpen ? "#EFF6FF" : "#fff", color: "#0369A1", borderRadius: 5, cursor: "pointer" } }, _rAddOpen ? "✕ 閉じる" : "＋ 追加");
            })(),
            React.createElement("button", { type: "button", title: "選択肢の名前変更・削除モード（✎で改名・×で削除）", onClick: function() { setFReasonMgr(!fReasonMgr); setFRsnInput(null); }, style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, border: "1px solid " + (fReasonMgr ? "#B91C1C" : "#ddd"), background: fReasonMgr ? "#FEF2F2" : "#fff", color: fReasonMgr ? "#B91C1C" : "#888", borderRadius: 5, cursor: "pointer" } }, fReasonMgr ? "完了" : "✎ 編集")
          ),
          fRsnInput ? React.createElement("div", { style: { display: "flex", gap: 5, marginTop: 2, alignItems: "center", flexWrap: "wrap" } },
            // 根拠のインライン追加/改名（2026-07-06e）: window.prompt廃止＝iPad standalone対応。改名は_renameRで過去記録の根拠名も一括追従（従来どおり）。
            fRsnInput.old != null ? React.createElement("span", { style: { fontSize: 10, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "『" + fRsnInput.old + "』を改名:") : null,
            React.createElement(FastInput, {
              type: "text",
              value: fRsnInput.val || "",
              onChange: function(v) { _rsnValRef.current = v; setFRsnInput(function(p) { return p ? Object.assign({}, p, { val: v }) : p; }); },
              placeholder: fRsnInput.old != null ? "新しい名前" : "新しい根拠の選択肢",
              style: { flex: 1, minWidth: 120, padding: "6px 9px", fontSize: 12, border: "1px solid #93C5FD", borderRadius: 6, background: "#fff", boxSizing: "border-box" }
            }),
            React.createElement("button", { type: "button", onClick: function() {
              _fiFlushAll();
              var _nm = (_rsnValRef.current || "").trim();
              if (!_nm) return;
              if (fRsnInput.old != null) _renameR(fRsnInput.old, _nm); else _addR(_nm);
              _rsnValRef.current = "";
              setFRsnInput(null);
            }, style: { padding: "6px 14px", fontSize: 12, fontWeight: 700, background: "#0369A1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap" } }, fRsnInput.old != null ? "変更" : "追加"),
            React.createElement("button", { type: "button", onClick: function() { _rsnValRef.current = ""; setFRsnInput(null); }, style: { padding: "6px 10px", fontSize: 12, fontWeight: 700, background: "#fff", color: "#888", border: "1px solid #ddd", borderRadius: 6, cursor: "pointer" } }, "✕")
          ) : null,
          fOtherOn ? React.createElement(FastInput, { value: fAddReasonOther, onChange: function(v) { setFAddReasonOther(v); }, placeholder: "その他の理由を入力（複数は / で区切り）", style: { padding: "4px 8px", fontSize: 12, border: "1px solid #cbd5e1", borderRadius: 5, outline: "none", width: "100%", maxWidth: 280, boxSizing: "border-box" } }) : null
        );
      })() : null,
      (function() {
        // RN加算α値の行（全シグナル・追加α（根拠含む）行の下）2026-07-08h。〇×→〇で加算値（円・そのまま）をαに加算。すぐ横に暫定EP（水準線値＋合計α）を小さく表示＝EPを見て要否判断。
        // 2026-07-20b 手動で触ったら自動判定を止める（_offAuto）＝以後αや水準線を動かしても上書きされない。「↺自動」で復帰。
        var _offAuto = function() { if (fRnAuto) setFRnAuto(false); };
        var _setRV = function(val) { _offAuto(); var _v = _toHankakuNum(val); if (_v === "") { setFRnVal(""); return; } var n = Number(_v); if (isNaN(n)) return; if (n > 50) n = 50; if (n < 0) n = 0; setFRnVal(String(n)); };
        var _stepRV = function(delta) { _offAuto(); setFRnVal(function(prev) { var base = (prev !== "" && !isNaN(Number(prev))) ? Number(prev) : 0; var n = base + delta; if (n > 50) n = 50; if (n < 0) n = 0; return String(n); }); };
        var _rnOn = fRnUsed === "○";
        var _rnAddShown = (fRnVal !== "" && !isNaN(Number(fRnVal))) ? Number(fRnVal) : 0;
        var _epPrev = (function() { var _lv = parseFloat(fLevelPrice); if (fLevelPrice === "" || isNaN(_lv)) return null; return Math.round((_lv + (isNaN(_fAlpha) ? 0 : _fAlpha)) * 100) / 100; })();
        return React.createElement("div", {
          style: { display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 6, background: "#EFF6FF", border: "1px solid #BFDBFE", fontSize: 12, flexWrap: "wrap" }
        },
          React.createElement("span", { style: { color: "#555", fontWeight: 600 } }, "RN加算"),
          // 2026-09-02 中RN(…50)／大RN(…00)のどちらを狙っているかのバッジ。種別はRN前EPの下二桁から都度導出＝保存しない。
          _fRnKindI ? React.createElement("span", { title: "RN加算“前”の最終EP " + _fRnPreEp + "円 → 直近のキリ番は " + _fRnKindI.target + "（" + _fRnKindI.label + "）。中RN＝下二桁1〜49／大RN＝51〜99（…00＝100・1000台）。閾値は種別ごとに設定できます（🔢RN加算タブ→閾値）",
            style: { fontSize: 9.5, fontWeight: 800, color: _fRnKindI.color, background: _fRnKindI.bg, border: "1px solid " + _fRnKindI.bd, borderRadius: 5, padding: "1px 6px", whiteSpace: "nowrap" } }, _fRnKindI.label) : null,
          React.createElement("div", { style: { display: "inline-flex", gap: 4 } },
            [["○", "○", "要", "#C0392B", "#FCEBEB"], ["×", "×", "不要", "#1E8449", "#EAF3DE"]].map(function(kv) {
              var on = fRnUsed === kv[0];
              return React.createElement("button", { key: kv[0], type: "button",
                onClick: function() { _offAuto(); setFRnUsed(kv[0]); if (kv[0] === "○" && fRnVal === "") setFRnVal("5"); },
                title: kv[0] === "○" ? "ラウンドナンバー（キリ番）をまたぐ＝入力値をそのままαに加算" : "RN加算なし＝加算しない",
                style: { padding: "2px 8px", fontSize: 12, fontWeight: on ? 800 : 600, border: on ? ("2px solid " + kv[3]) : "1px solid #ddd", background: on ? kv[4] : "#fff", color: on ? kv[3] : "#999", borderRadius: 5, cursor: "pointer", lineHeight: 1.3 } },
                kv[1], React.createElement("span", { style: { fontSize: 9, marginLeft: 2, fontWeight: 600 } }, kv[2]));
            })
          ),
          _rnOn ? React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #BFDBFE", borderRadius: 4, overflow: "hidden" } },
            React.createElement("input", {
              type: "text", inputMode: "numeric", min: "0", max: "50", step: "1",
              value: fRnVal,
              onChange: function(e) { _setRV(e.target.value); },
              placeholder: "5",
              style: { padding: "3px 6px", fontSize: 13, fontWeight: 800, color: "#1D4ED8", border: "none", outline: "none", background: "#fff", width: 56, textAlign: "right", boxSizing: "border-box" }
            }),
            _stepBtn(function() { _stepRV(1); }, function() { _stepRV(-1); })
          ) : null,
          _rnOn ? React.createElement("span", { style: { fontSize: 12, color: "#64748B" } }, "円") : null,
          _rnOn ? React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" } }, "→ ＋" + _rnAddShown + "円を加算" + (_fRnKindI ? ("（" + _fRnKindI.target + "へ）") : "")) : null,
          // 2026-07-20b 自動判定の状態表示。自動中＝バッジ／手動上書き中＝「↺自動」ボタンで復帰。水準線未入力は判定不可のヒント。
          fRnAuto
            ? React.createElement("span", { title: "最終EP（基準ライン＋基底α＋浮き足加算）の下二桁が、中RNは 50−T〜49（→…50）・大RNは 100−T〜99（→…00＝100・1000台）なら自動で〇にして、そのキリ番ちょうどまで加算します。閾値Tは中RN・大RNで別々に設定できます（🔢RN加算タブ→閾値）。〇×か数値を手で変えると自動は止まります。", style: { fontSize: 9.5, fontWeight: 700, color: "#1D4ED8", background: "#DBEAFE", border: "1px solid #93C5FD", borderRadius: 5, padding: "1px 6px", whiteSpace: "nowrap" } },
                _fRnAutoAdd == null ? "自動判定：基準ラインを入力すると効きます" : (_fRnAutoAdd > 0 ? ("自動判定中" + (_fRnKindI ? ("・" + _fRnKindI.label) : "")) : "自動判定中（対象外）"))
            : React.createElement("button", { type: "button", onClick: function() { setFRnAuto(true); },
                title: "自動判定に戻す（最終EPの下二桁から〇×と加算値を自動でセットし直します）",
                style: { fontSize: 9.5, fontWeight: 700, color: "#B45309", background: "#FFF7ED", border: "1px solid #FDBA74", borderRadius: 5, padding: "1px 7px", cursor: "pointer", whiteSpace: "nowrap" } }, "↺ 自動に戻す（手動中）"),
          React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 3, marginLeft: 4, padding: "1px 7px", borderRadius: 6, background: "#DBEAFE", border: "1px solid #93C5FD", whiteSpace: "nowrap" } },
            React.createElement("span", { style: { fontSize: 9.5, color: "#1D4ED8", fontWeight: 700 } }, "暫定EP"),
            React.createElement("span", { title: "基準ライン＋合計α値（RN加算を含む）＝この設定でのエントリー予定価格の目安。EPを見てRN加算の要否を判断（下の最終EP欄と同じ値）。", style: { fontSize: 12, fontWeight: 800, color: "#1E3A8A", fontVariantNumeric: "tabular-nums" } }, _epPrev != null ? String(_epPrev) : "—"),
            React.createElement("span", { style: { fontSize: 9.5, color: "#93C5FD" } }, "円"))
        );
      })(),
      (function() {
        // 合計α値バー（案B 2026-07-03→2026-07-13応用α化→2026-07-14f 浮き足を合計α値に戻す）: 内訳（base-levelα＝基本α or 応用α ＋浮き足＋RN）を常設表示。予定EPは水準線＋_fAlpha（合計α＝浮き足込み）。
        return React.createElement("div", {
          style: { display: "inline-flex", alignItems: "baseline", gap: 6, padding: "5px 12px", borderRadius: 6, background: "#F8FAFC", border: "1px solid #CBD5E1", fontSize: 12, flexWrap: "wrap" }
        },
          React.createElement("span", { style: { color: "#334155", fontWeight: 700 } }, "合計α値"),
          React.createElement("span", { style: { fontSize: 16, fontWeight: 800, color: "#0F172A", lineHeight: 1 } }, _fAlpha),
          React.createElement("span", { style: { fontSize: 11, color: "#64748B" } }, "円"),
          (fUkiUsed === "○")
            ? React.createElement("span", { style: { fontSize: 11, color: "#64748B" } }, "＝ 浮き足 ",
                React.createElement("span", { style: { color: "#15803D", fontWeight: 700 } }, _fUkiAdd),
                _fRnAdd > 0 ? React.createElement("span", null, " ＋ RN ", React.createElement("span", { style: { color: "#1D4ED8", fontWeight: 700 } }, _fRnAdd)) : null)
            : React.createElement("span", { style: { fontSize: 11, color: "#64748B" } }, "＝ " + (fAlphaKind === "special" ? "応用" : "基本") + " ",
                React.createElement("span", { style: { color: fAlphaKind === "special" ? "#92400E" : "#0369A1", fontWeight: 700 } }, _fBaseLevel),
                _fRnAdd > 0 ? React.createElement("span", null, " ＋ RN ", React.createElement("span", { style: { color: "#1D4ED8", fontWeight: 700 } }, _fRnAdd)) : null),
          React.createElement("span", { title: "基準ライン＋合計α値（基本/応用＋浮き足＋RN）＝実際のエントリー予定価格。", style: { fontSize: 11, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap", marginLeft: 4 } }, "→ 最終EP ", React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#1E3A8A" } }, (function() { var _lv = parseFloat(fLevelPrice); if (fLevelPrice === "" || isNaN(_lv)) return "—"; return String(Math.round((_lv + (isNaN(_fAlpha) ? 0 : _fAlpha)) * 100) / 100); })()), "円")
        );
      })()],
      [React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 } },
      (function() {
        return null;   // 2026-11-16 損切り撤去＝損切り値の入力欄は出さない（保存済みの cutLine は残すが使わない）
        var _ckC = fStock + "_" + fDate;
        var _cdC = data.charts && data.charts[_ckC];
        var _cv = _cdC && _cdC.cutLine != null ? _cdC.cutLine : 15;
        var _saveCut = function(val) {
          var _v = _toHankakuNum(val);
          var n = _v !== "" ? Number(_v) : null;
          if (n != null && !isNaN(n)) { if (n < 1) n = 1; if (n > 30) n = 30; }
          save(function(prev) {
            var _pCharts = prev.charts || {};
            var _nc = Object.assign({}, _pCharts);
            var _entry = Object.assign({}, _nc[_ckC] || {});
            if (n != null && !isNaN(n)) _entry.cutLine = n;
            else delete _entry.cutLine;
            _nc[_ckC] = _entry;
            return Object.assign({}, prev, { charts: _nc });
          });
        };
        return React.createElement("div", {
          style: { display: "inline-flex", alignItems: "center", gap: 6,
            padding: "4px 10px", borderRadius: 6, background: "#FEF2F2",
            border: "1px solid #FECACA", fontSize: 12 }
        },
          React.createElement("span", { style: { color: "#555", fontWeight: 600 } }, "損切り値"),
          React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #FECACA", borderRadius: 4, overflow: "hidden" } },
            React.createElement("input", {
              type: "text", inputMode: "numeric", min: "1", max: "30", step: "1",
              value: _cv != null ? String(_cv) : "15",
              onChange: function(e) { _saveCut(e.target.value); },
              placeholder: "10",
              style: { padding: "3px 6px", fontSize: 13, fontWeight: 800, color: "#7F1D1D",
                       border: "none", outline: "none", background: "#fff", width: 64,
                       textAlign: "right", boxSizing: "border-box" }
            }),
            _stepBtn(
              function() { save(function(prev) { var _pC = Object.assign({}, (prev && prev.charts) || {}); var _ent = Object.assign({}, _pC[_ckC] || {}); var _n = _ent.cutLine != null ? _ent.cutLine : 15; if (_n >= 30) return prev; _ent.cutLine = _n + 1; _pC[_ckC] = _ent; return Object.assign({}, prev, { charts: _pC }); }); },
              function() { save(function(prev) { var _pC = Object.assign({}, (prev && prev.charts) || {}); var _ent = Object.assign({}, _pC[_ckC] || {}); var _n = _ent.cutLine != null ? _ent.cutLine : 15; if (_n <= 1) return prev; _ent.cutLine = _n - 1; _pC[_ckC] = _ent; return Object.assign({}, prev, { charts: _pC }); }); }
            )
          ),
          React.createElement("span", { style: { fontSize: 12, color: "#64748B" } }, "円")
        );
      })(),
        (function() {
          if (!_refCutPick) return null;
          var p = _refCutPick;
          return React.createElement("span", { title: "実現H1損益をほぼ維持できる範囲で最小（タイト）の損切り値（この銘柄の前日までの算入記録から）。バッジ＝想定損益（手じまい）基準で同じ選定をした並走値（デュアル評価 2026-07-12）", style: { fontSize: 11, fontWeight: 600, color: "#7F1D1D", whiteSpace: "nowrap" } },
            "推奨損切り：", React.createElement("span", { style: { fontWeight: 800 } }, p.cut + "円"),
            p.status === "na"
              ? React.createElement("span", { style: { color: "#B45309", marginLeft: 3, fontSize: 10 } }, "（参考）")
              : React.createElement("span", { style: { color: "#94A3B8", marginLeft: 3, fontSize: 10 } }, "（H1平均" + (p.mean != null ? (p.mean >= 0 ? "+" : "") + Math.round(p.mean) : "—") + "円・損切" + (p.stopRate != null ? Math.round(p.stopRate * 100) : "—") + "%・" + (p.n || 0) + "件）"));
        })())]
      )),
      _vapInOs ? null : _alphaMemoEl(),

      isV2Form ? (function() {
        var _ef = _epFormState || {};
        // △確信度エントリー（EP足より“前”の足に△の到達期待）→ H1期待度○は不可（EP自体が（）外0・参考）。
        // EP=OS2(epIdx1)→OS1△ / EP=OS3(epIdx2)→OS1△orOS2△。OS1がEP(epIdx0)は無条件○。
        var _epTriForm = (_ef.epIdx === 1 && fOs1Exp === "△") || (_ef.epIdx === 2 && (fOs1Exp === "△" || fOs2Exp === "△"));
        var _expB = function(cur, setFn, disabled, disabledOpts) {
          return React.createElement("div", { style: { display: "flex", gap: 3 } },
            [["○", "#C0392B", "#FCEBEB"], ["△", "#B45309", "#FEF3C7"], ["×", "#1E8449", "#EAF3DE"]].map(function(kv) {
              var on = cur === kv[0];
              var bd = !!disabled || (disabledOpts && disabledOpts.indexOf(kv[0]) >= 0);  // 全無効(前段×) or 選択肢別無効(H1=△→H2の○のみ不可)
              return React.createElement("button", { key: kv[0],
                onClick: bd ? null : function() { setFn(on ? null : kv[0]); },
                disabled: !!bd,
                title: bd ? (disabled ? "前段で×（撤退・見送り）のため、ここも自動的に×になります" : "上位段が△のため○は選べません（自動的に△になります）") : null,
                style: { padding: "2px 9px", fontSize: 12, fontWeight: 700, borderRadius: 5, cursor: bd ? "not-allowed" : "pointer",
                  border: "1.5px solid " + (on ? kv[1] : "#ddd"), background: on ? kv[2] : "#fff", color: on ? kv[1] : "#999", opacity: (bd && !on) ? 0.35 : 1 } }, kv[0]);
            }));
        };
        // 次足期待度スロット（足固定 i=0..3=OS1..OS4・常時表示・ラベル統一）2026-07-06: その足の引けで「次の足へ継続するか」（待ち足=α待ち続行/EP以降=保有継続）。
        // lock=前段×（EP境界は跨がない＝×見送りでもH判断を参考記録できる）・○不可=EP足スロットで△確信度/EP以降で前段△。値は足に固定＝EP（α）が動いても残る。
        var _nxRow = function(i) {
          var _ei = _ef.epIdx;
          var lock = i > 0 && i !== _ei && fNxs[i - 1] === "×";
          var noMaru = (_ei >= 0 && i === _ei && _epTriForm) || (_ei >= 0 && i > _ei && fNxs[i - 1] === "△");
          return _row("次足期待度", _expB(fNxs[i], function(v) { _setNx(i, v); }, lock, noMaru ? ["○"] : null), true);
        };
        var _numIn = function(val, setVal) {
          return React.createElement("input", { type: "text", inputMode: "numeric",
            value: val, onChange: function(e) { setVal(_toHankakuNum(e.target.value)); }, placeholder: "0",
            style: { padding: "4px 4px", border: "none", outline: "none", background: "#fff", width: 40, textAlign: "right", fontSize: 13, boxSizing: "border-box" } });
        };
        var _signB = function(sign, setSign) {
          // Hold1高値欄と同方式の3状態サイクル（OS系規約: "+"=↑正・"-"=↓負）。手入力0でも↕に強制しない。
          var lab = sign === "-" ? "↓" : sign === "+" ? "↑" : "↕";
          var col = sign === "+" ? "#C0392B" : sign === "-" ? "#1E8449" : "#999";
          return React.createElement("button", {
            onClick: function() { setSign(sign === "+" ? "-" : sign === "-" ? null : "+"); },
            style: { padding: "4px 6px", fontSize: 13, fontWeight: sign ? 700 : 400, border: "none", borderRight: "1px solid #ccc", background: sign === "+" ? "#FCEBEB" : sign === "-" ? "#EAF3DE" : "#f5f4f0", color: col, cursor: "pointer", minWidth: 30, flexShrink: 0 }
          }, lab);
        };
        // 符号付き入力（Hold1高値方式）: [↑↓↕][数値][▲▼=_applySignedで符号跨ぎ増減]
        var _sIn = function(val, setVal, sign, setSign, ref) {
          return React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 5, overflow: "hidden" } },
            _signB(sign, setSign), _numIn(val, setVal),
            _stepBtn(function() { _applySigned(ref, 1, "+", "-", setVal, setSign); },
                     function() { _applySigned(ref, -1, "+", "-", setVal, setSign); }));
        };
        // OS4/OS5（hold*/hold2*フィールド）用: hold系符号規約（"-"=↑正・"+"=↓負）の符号ボタン＋符号付き入力
        var _signBH = function(sign, setSign) {
          var lab = sign === "-" ? "↑" : sign === "+" ? "↓" : "↕";
          var col = sign === "-" ? "#C0392B" : sign === "+" ? "#1E8449" : "#999";
          return React.createElement("button", {
            onClick: function() { setSign(sign === "-" ? "+" : sign === "+" ? null : "-"); },
            style: { padding: "4px 6px", fontSize: 13, fontWeight: sign ? 700 : 400, border: "none", borderRight: "1px solid #ccc", background: sign === "-" ? "#FCEBEB" : sign === "+" ? "#EAF3DE" : "#f5f4f0", color: col, cursor: "pointer", minWidth: 30, flexShrink: 0 }
          }, lab);
        };
        var _sInH = function(val, setVal, sign, setSign, ref, after) {
          return React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 5, overflow: "hidden" } },
            _signBH(sign, setSign), _numIn(val, setVal),
            _stepBtn(function() { _applySigned(ref, 1, "-", "+", setVal, setSign, after); },
                     function() { _applySigned(ref, -1, "-", "+", setVal, setSign, after); }));
        };
        // OS1高値（常に↑・0以上）。長押し連続増減のため最新値は関数アップデータで読む（OS2高値の_applySigned同様）。
        var _uIn = function(val, setVal) {
          return React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 5, overflow: "hidden" } },
            _numIn(val, setVal),
            _stepBtn(function() { setVal(function(v) { return String((Number(v) || 0) + 1); }); },
                     function() { setVal(function(v) { return String(Math.max(0, (Number(v) || 0) - 1)); }); }));
        };
        var _row = function(lab, node, noUnit) {
          return React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4 } },
            React.createElement("span", { style: { fontSize: 10, color: "#666", fontWeight: 600, width: 40, flexShrink: 0 } }, lab), node,
            noUnit ? null : React.createElement("span", { style: { fontSize: 10, color: "#999" } }, "円"));
        };
        // role: "EP"(青枠)/"H1"/"H2"(グレーチップ)/null。役割は現在の採用αからライブ導出（_fRoleOf）。
        var _legCol = function(label, role, rows) {
          var isEp = role === "EP";
          // 5分足の確定足の目印 2026-10-26: 時刻欄（OS1の1分足）＋足番号分で、各OSの時刻を見出しの右に小さく出し、確定足（分の1の位が4/9）には「5分確定」バッジ。表示だけ（計算・確定待ちとは連動しない）。
          var _k = Number(String(label).replace(/\D/g, "")) - 1;
          var _tm = (_k >= 0) ? _epCeTimeAt(fTime, _k) : null;
          var _c5 = !!(_tm && _epIs5mConf(fTime, _k));
          return React.createElement("div", { key: label, style: { display: "flex", flexDirection: "column", gap: 4, padding: "6px 8px", border: "1px solid " + (isEp ? "#0369A1" : "#eee"), borderRadius: 6, background: _c5 ? "#F0FDF4" : isEp ? "#F0F9FF" : "#fff" } },   // 2026-11-25 5分足の確定足の欄はほんのり薄緑（ユーザー指示・EPの欄は青枠のまま）
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4 } },
              React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: "#9A3412" } }, label),
              role ? React.createElement("span", { style: { fontSize: 9, fontWeight: 800, color: "#fff", background: isEp ? "#0369A1" : "#64748B", padding: "1px 5px", borderRadius: 4 } }, role) : null,
              _c5 ? React.createElement("span", { title: "5分足の確定足（" + _tm + "＝分の1の位が4か9）", style: { fontSize: 9, fontWeight: 800, color: "#0E7490", background: "#CFFAFE", border: "1px solid #67E8F9", padding: "0 5px", borderRadius: 4, whiteSpace: "nowrap" } }, "5分確定") : null,
              _tm ? React.createElement("span", { style: { marginLeft: "auto", fontSize: 10, fontVariantNumeric: "tabular-nums", fontWeight: _c5 ? 800 : 600, color: _c5 ? "#0E7490" : "#94A3B8" } }, _tm) : null),
            rows);
        };
        var _eChip = (function() {
          var j = _ef.judge;
          if (j === "ok") return React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: "#C0392B", background: "#FCEBEB", border: "1px solid #C0392B", borderRadius: 5, padding: "2px 8px" } }, "E：○（EP=OS" + (_ef.epIdx + 1) + (_ef.ce ? (_ef.top ? "・直上VAP" : _ef.nx ? "・次の足の始値" : "・終値") : "") + "）");
          if (j === "x") return React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: "#B45309", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 5, padding: "2px 8px" } }, "E：×　∵次足期待度×");
          if (j === "miss") return React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: "#7C3AED", background: "#F5F3FF", border: "1px solid #7C3AED", borderRadius: 5, padding: "2px 8px" } }, "E：未達（3本以内にα値到達なし）");
          return React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#999", background: "#f5f4f0", borderRadius: 5, padding: "2px 8px" } }, "E：判定待ち");
        })();
        var _epPnlChip = (function() {
          if (_ef.judge !== "ok" || _ef.epHigh == null || _ef.alpha == null) return null;
          var _bs0 = _fSplitForm ? _elBSplitStage(_fVSig, _fAlpha, _fCutLine, 0) : null;   // 2026-11-20z4 Bは①のEP足の時点の合計（②が入っていなければ①だけ）
          if (_bs0) return React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: _bs0.t > 0 ? "#C0392B" : _bs0.t < 0 ? "#1E8449" : "#888" } }, "EP損益 " + (_bs0.t > 0 ? "+" : "") + _bs0.t.toLocaleString() + "円");
          var _cl = Infinity;   // 2026-11-16 損切り撤去
          var _df = _ef.epHigh - _ef.alpha;
          // 2026-07-29 終値撤退方式へ追従: 旧実装は高値がラインに触れたら -(高値−α)×100（＝ラインで約定する前提の
          //   旧式。_elDynPlanned が「旧実装の分岐は廃止」として捨てた式）を使っていたため、入力中にこの欄が出す額と
          //   保存後に表・集計が出す額（撤退足の終値ベース）が必ず食い違っていた。終値(epConf)基準に一本化する。
          //   終値が未入力のときだけ、旧式を保守的なフォールバックとして残す（_elRideVals と同じ倒し方）。
          var _pnl = (_ef.epConf != null) ? Math.round((_ef.px - _ef.epConf) * 100 * _fKf) : (_df >= _cl ? -Math.round(_df * 100 * _fKf) : null);   // 1000株換算 2026-11-20s
          if (_ef.ce) _df = 0;   // 確定足エントリー＝EP足では損切りしない
          if (_pnl == null) return null;
          return React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: _pnl > 0 ? "#C0392B" : _pnl < 0 ? "#1E8449" : "#888" } },
            "EP損益 " + (_pnl > 0 ? "+" : "") + _pnl.toLocaleString() + "円" + ((_df >= _cl && _pnl < 0) ? "（損切り）" : ""));   // 損切り＝ラインに触れて【かつ】損。触れても終値が利益側なら付けない
        })();
        return React.createElement(React.Fragment, null,
          React.createElement("div", { style: Object.assign({}, SH_, { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }) },
            "OS",
            caLine.st === "ok" ? React.createElement("button", { type: "button", onClick: function() { _osApplyAuto(false); }, title: "CAの1分足から OS1〜OS5 の高値・確定値（高値／終値−基準ライン）を全部入れ直します（次足期待度は変えません）",
              style: { fontSize: 10, padding: "2px 8px", border: "1px solid #0EA5E9", borderRadius: 6, background: "#F0F9FF", color: "#0369A1", cursor: "pointer", fontWeight: 700, textTransform: "none", letterSpacing: 0 } }, "📥 チャートからOSを入れる") : null,
            fOsAutoMsg ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, textTransform: "none", letterSpacing: 0, color: /^✓/.test(fOsAutoMsg) ? "#16A34A" : "#B45309" } }, fOsAutoMsg) : null   // 2026-07-20b インライン実装から共通部品へ＝分足欄の右の欄と完全に同一（同じstateなので相互に自動反映）

          ),
          // 確定待ち（旧5分足確定足 2026-10-17→2026-10-19改称・手動のみ）: α値に届いた最初の足のOS足の確定を待つ＝その足の終値でエントリーした扱い。
          (function() {
            var _ef = _epFormStateCe || {};   // 2026-11-20z4 確定待ち（②）の表示は確定待ちの判定で（Bの _epFormState は①）
            var _k0 = _ef.k0 != null ? _ef.k0 : -1;
            var _tAt = _k0 >= 0 ? _epCeTimeAt(fTime, _k0) : null;
            var _lv = parseFloat(fLevelPrice), _hasLv = fLevelPrice !== "" && !isNaN(_lv);
            var _pxTxt = function(rel) { return _hasLv ? String(Math.round((_lv + rel) * 100) / 100) : ("基準ライン" + (rel >= 0 ? "+" : "") + rel); };
            var _cl = _fCutLine != null ? _fCutLine : 15;
            var _ciNode = null;
            if (_ef.ce && (_ef.top || _ef.epConf != null)) {
              var _ci = _elCeInfo(_fVSig, _fAlpha, _fCutLine);
              var _dv = _ci ? _ci.diff : null;
              var _epPx = (_ef.top || _ef.nx) ? _ef.px : _ef.epConf, _epLbl = _ef.top ? "直上VAP" : _ef.nx ? ("OS" + (_ef.epIdx + 1) + "の始値") : "終値";   // 2026-11-30 次の足の始値   // 直上VAPに届いたら直上VAPが約定値 2026-10-28
              _ciNode = [
                React.createElement("span", { key: "px", title: _epLbl + "で約定", style: { fontSize: 11, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "→ " + (_kdBLike(fKakudo) ? "最終EP②" : fKakudo === "D" ? "最終EP①" : "最終EP") + " ",
                  React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#1E3A8A", fontVariantNumeric: "tabular-nums" } }, _pxTxt(_epPx)), "円"),   // 2026-11-20i EP①の「→ 最終EP」と同じ見た目
                (_fAlpha != null && !isNaN(_fAlpha) && _epPx != null) ? React.createElement("span", { key: "df", title: "最終EP" + (_kdBLike(fKakudo) ? "①" : "") + "（基準ライン＋VAP）から何円上でエントリーになったか（損益ではありません）", style: { fontWeight: 700, color: "#0E7490" } },
                  (function() { var _d = Math.round(_epPx * 100) / 100; return "基準ライン" + (_d >= 0 ? "+" : "−") + Math.abs(_d) + "円"; })()   /* 2026-11-20v 基準ラインからの差（ユーザー指示） */) : null
              ];
            } else if (_ef.skipIdx != null && _ef.skipIdx >= 0) {
              // 2026-11-25 確定足で入らなかったとき：その後（撤退前）に入れていれば「→ 最終EP②（①）〇円 基準ライン+〇円」・入れていなければ「未エントリー」だけ（ユーザー指示・説明文は撤去）
              var _sdS = (_fSplitForm && _fVSig) ? _elSplitDef(_fVSig, _fAlpha) : null;
              var _rS = _sdS ? (_kdBLike(fKakudo) ? _epResolve(_sdS.sC, _sdS.aC) : _epResolve(_sdS.sA, _sdS.aA)) : (_fVSig ? _epResolve(_fVSig, _fAlpha) : null);
              var _inS = !!(_rS && _rS.judge === "ok" && _rS.epIdx >= 0 && _rS.px != null);
              var _lblS = _kdBLike(fKakudo) ? "最終EP②" : fKakudo === "D" ? "最終EP①" : "最終EP";
              _ciNode = _inS ? [
                React.createElement("span", { key: "px", title: "OS" + (_rS.epIdx + 1) + "で約定", style: { fontSize: 11, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "→ " + _lblS + " ",
                  React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#1E3A8A", fontVariantNumeric: "tabular-nums" } }, _pxTxt(Number(_rS.px))), "円"),
                React.createElement("span", { key: "df", style: { fontWeight: 700, color: "#0E7490" } }, (function() { var _d = Math.round(Number(_rS.px) * 100) / 100; return "基準ライン" + (_d >= 0 ? "+" : "−") + Math.abs(_d) + "円"; })())
              ] : [
                React.createElement("span", { key: "sk", style: { color: "#B45309", fontWeight: 700 } }, "→ " + (_kdBLike(fKakudo) ? "②は未エントリー（0円）" : "未エントリー")),
                null
              ];
            }
            var _topP = [   // 2026-11-20k [0]直上VAPオンオフ [1]直上VAP入力 [2]OS時刻 [3]最終EP②・基準ライン+〇円
              fCeOn ? React.createElement("span", { role: "switch", "aria-checked": !!fCeTopOn, onClick: function() { setFCeTopOn(!fCeTopOn); }, title: "オン：確定を待つ間に直上VAPまで上がったら、その値でエントリーした扱い。オフ：終値エントリーだけ（直上VAPは使わない）。",
                style: { display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", userSelect: "none", fontSize: 11, fontWeight: 700, color: fCeTopOn ? "#0E7490" : "#94A3B8" } },
                React.createElement("span", { style: { position: "relative", display: "inline-block", width: 34, height: 18, borderRadius: 9, background: fCeTopOn ? "#0E7490" : "#CBD5E1", transition: "background .15s", flexShrink: 0 } },
                  React.createElement("span", { style: { position: "absolute", top: 2, left: fCeTopOn ? 18 : 2, width: 14, height: 14, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,.3)", transition: "left .15s" } })),
                (fKakudo === "D" ? "直上VAP① " : "直上VAP ") + (fCeTopOn ? "オン" : "オフ")) : null,   // 2026-11-24 Dは直上VAP①（②に直上VAP②があるため）
              (fCeOn && fCeTopOn) ? React.createElement("span", { title: "確定を待つ間に株価がここまで上がったら、その値で即エントリーした扱い（届かなければ終値エントリー）。VAPより上の株価を入れる。", style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 7px", borderRadius: 6, background: "#ECFEFF", border: "1px solid #67E8F9" } },
                React.createElement("span", { style: { color: "#0E7490", fontWeight: 700 } }, fKakudo === "D" ? "直上VAP①" : "直上VAP"),
                React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #67E8F9", borderRadius: 4, overflow: "hidden" } },
                  React.createElement("input", { type: "text", inputMode: "decimal", value: fCeTopPx, placeholder: "株価",
                    onChange: function(e) { setFCeTopPx(_toHankakuDecimal(e.target.value)); },
                    style: { padding: "2px 5px", fontSize: 12, fontWeight: 700, color: "#155E75", border: "none", outline: "none", background: "#fff", width: 70, textAlign: "right", boxSizing: "border-box" } }),
                  _stepBtn(function() { _ceTopStep(1); }, function() { _ceTopStep(-1); })),   // ▲▼で1円ずつ 2026-10-28b
                React.createElement("span", { style: { color: "#94A3B8" } }, "円"),
                _fCeTopRel != null ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: (_fAlpha != null && !(_fCeTopRel > _fAlpha)) ? "#B91C1C" : "#64748B" } },
                  "＝基準ライン" + (function() { var _r = Math.round((Number(fCeTopPx) - Number(fLevelPrice)) * 100) / 100; return (_r >= 0 ? "+" : "") + _r; })() + (_fCeTopRel !== Math.round((Number(fCeTopPx) - Number(fLevelPrice)) * 100) / 100 ? "（補正後 " + (_fCeTopRel >= 0 ? "+" : "") + _fCeTopRel + "）" : "") + (_fAlpha != null && !(_fCeTopRel > _fAlpha) ? "（VAP以下）" : ""))
                  : (fCeTopPx !== "" && (fLevelPrice === "" || fLevelPrice == null)) ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#B91C1C" } }, "基準ラインが必要") : null) : null,
              (_k0 >= 0 && fKakudo !== "C" && fKakudo !== "D") ? React.createElement("span", { style: { fontSize: 10, color: "#94A3B8", fontWeight: 600 } }, "OS" + (_k0 + 1) + (_tAt ? "＝" + _tAt : "")) : null,
              _ciNode];
            var c = _KAKUDO_COL.B;
            var _cwLine = fCeOn ? React.createElement(_CloseWaitLine, { data: data }) : null;   // 2026-11-22 ⏸ 終値で入る vs 待つ（結論の一行＋詳しく見る）
            // 2026-11-20d 基準ライン（旧 水準線値）と予定EPは確度を選んでから出す（既存記録を開いたときは出す）。VAP補正・RN補正・VAP分析は共通＝上、VAP値と→予定EPはEP①（A・Cは単独の行）。
            var _kdOpen = !!fKakudo || isEdit;
            var _vp = _vapInOs ? _vapParts() : null;
            var _epTx = _hasLv ? String(Math.round((_lv + (isNaN(_fAlpha) ? 0 : _fAlpha)) * 100) / 100) + "円" : "—";
            var _rowS = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
            var _lvRow = React.createElement("div", { style: _rowS }, _lvPriceBox("lv_os"), _vp ? _vp.vap /* 2026-11-20z2 VAP値は基準ラインの右（ユーザー指示・全確度） */ : (fKakudo === "C" || fKakudo === "D") ? null : React.createElement("div", {
              style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 7px", borderRadius: 6, background: "#EFF6FF", border: "1px solid #BFDBFE", fontSize: 11, fontWeight: 400, textTransform: "none", letterSpacing: 0 }
            },
              React.createElement("span", { style: { color: "#1D4ED8", fontWeight: 700 } }, "最終EP"),
              React.createElement("span", { title: "基準ライン＋合計α値（基本／応用＋浮き足＋RN）＝自動計算。エントリー予定価格の目安。", style: { fontSize: 12, fontWeight: 800, color: "#1E3A8A", fontVariantNumeric: "tabular-nums", minWidth: 36, textAlign: "right" } },
                (function() { var _lv = parseFloat(fLevelPrice); if (fLevelPrice === "" || isNaN(_lv)) return "—"; var _ep = _lv + (isNaN(_fAlpha) ? 0 : _fAlpha); return String(Math.round(_ep * 100) / 100); })()
              ),
              React.createElement("span", { style: { fontSize: 11, color: "#94A3B8" } }, "円"),
              React.createElement("span", { style: { fontSize: 9, color: "#93C5FD", fontWeight: 700 } }, "自動")
            ));
            var _common = _vp ? React.createElement("div", { style: _rowS }, _kdSplit(fKakudo) ? null : _vp.adj, _kdSplit(fKakudo) ? null : _vp.rn, _vp.ana) : null;   // 2026-11-26 分割は補正をEP①・EP②の箱へ（VAP分析だけ上）
            var _adj1Row = (_vp && _kdSplit(fKakudo)) ? React.createElement("div", { style: _rowS }, _vp.adj, _vp.rn) : null;   // EP①の補正（VAP補正・RN補正）   // 2026-11-20f VAP分析は補正の右に横並び
            var _vapRow = (_vp && fKakudo !== "C" && fKakudo !== "D") ? React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 5 } }, _vp.ep) : null;   // 2026-11-20z2 VAP値は _lvRow へ（基準ラインの右）・最終EPは下   // 2026-11-20k 最終EPはVAP値の下
            var _ceRow = function(num) {   // 2026-11-20k 1段目＝名前＋直上VAPオンオフ／2段目＝直上VAP入力（＋OS時刻）／3段目＝最終EP②・基準ライン+〇円
              var _r = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
              return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 5 } },
                React.createElement("div", { style: _r }, React.createElement("span", { style: { fontWeight: 800, color: "#0E7490" } }, num ? "EP②（確定待ちor直上VAP）" : (_fCloseSig ? "OS1の確定待ち（終値で入る）" : "確定待ちor直上VAP")), _fCloseSig ? null : _topP[0], _fCloseSig ? null : _cwLine),
                (_topP[1] || _topP[2]) ? React.createElement("div", { style: _r }, _topP[1], _topP[2]) : null,
                (num && fCeTopOn && fCeTopPx !== "") ? _ep2AdjEl(fCeTopPx) : null,   // 2026-11-26 EP②の補正
                _topP[3] ? React.createElement("div", { style: _r }, _topP[3]) : null); };
            var _boxS = function(bd, bg) { return { padding: "6px 8px", border: "1px solid " + bd, background: bg, borderRadius: 7, display: "flex", flexDirection: "column", gap: 6 }; };
            // 2026-11-20i 確定待ちの理由はEP②（Cは確定待ちの箱）の中へ・名前は「Bにした理由」「Cにした理由」（ユーザー指示）
          var _reasonEl = fCeOn ? React.createElement("div", { style: { padding: "5px 8px", border: "1px solid #A5F3FC", background: "#F0FDFF", borderRadius: 7, alignSelf: "stretch", boxSizing: "border-box" } },
            React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#0E7490", marginBottom: 3 } }, (fKakudo === "B" || fKakudo === "C" || fKakudo === "D" || fKakudo === "F") ? fKakudo + "にした理由" : "確定待ちの理由",
              !isEdit ? React.createElement("span", { style: { color: "#DC2626", fontWeight: 800, marginLeft: 5, fontSize: 10 } }, "必須") : null,
              React.createElement("span", { style: { color: "#6B7280", fontWeight: 600, marginLeft: 6, fontSize: 10 } }, "複数選択できます")),
            React.createElement(_SnReasonPicker, { data: data, save: save, masterKey: "ceReasons", defaults: _DEF_CE_REASONS, sigKey: "ceReasons", noun: "確定待ちの理由",
              value: fCeReasons, onChange: function(l) { setFCeReasons(l); },
              tfMap: fCeRTf, onTfPick: function(rn, t) { setFCeRTf(function(prev) { var o = Object.assign({}, prev); if (t) o[rn] = t; else delete o[rn]; return o; }); } }),   // 2026-11-20l 分足は理由を押したときのポップアップで選ぶ（ユーザー指示）
            (!isEdit && _fCeRList().some(function(r) { return !fCeRTf[r]; })) ? React.createElement("div", { style: { fontSize: 10, fontWeight: 800, color: "#DC2626", marginTop: -4 } }, "(分足?) の理由を押して分足を選んでください") : null) : null;
            return React.createElement("div", { style: { margin: "0 0 6px 2px", display: "flex", flexDirection: "column", gap: 6, fontSize: 11 } },
              React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
                React.createElement("span", { style: { fontWeight: 800, color: "#44403C" } }, "エントリー確度"),
                React.createElement(_KakudoSeg, { value: fKakudo, onChange: _pickKakudo, letters: true, only: _fCloseSig ? _SN_CLOSE_KD : null }),   // 確定浮き足残りは C・D だけ 2026-11-25
                (_fCloseSig && fKakudo && _SN_CLOSE_KD.indexOf(fKakudo) < 0) ? React.createElement("span", { style: { fontSize: 10, fontWeight: 800, color: "#DC2626" } }, "確度" + fKakudo + "は使えません（" + _SN_CLOSE_SIG + "は C・D だけ）") : null,
                fKakudo === "F" ? React.createElement(_DSharesCtl, { value: fDShares, onChange: setFDShares, def: _fShDef(data), onSetDef: _fShSetDefFn(save), lbl: "EP①の株数", max: 1000, kd: "F" }) : _kdShares(fKakudo) ? React.createElement(_DSharesCtl, { value: fDShares, onChange: setFDShares, def: _dSharesDef(data), onSetDef: _dSharesSetDefFn(save) }) : null,   // 2026-11-20z2 株数は確度の右（枠・説明なし）
                _fKikiChip("kd"),   // 🛡 危機一髪（確度）2026-11-29c
                !fKakudo ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: (isEdit && fCeOn) ? "#0E7490" : "#DC2626" } }, (isEdit && fCeOn) ? "未設定（確定待ちオン）" : isEdit ? "未設定" : "必須（選ぶと基準ラインの欄が出ます）") : null),
              _reasonEl,   // 2026-11-20j B・Cにした理由はエントリー確度の直下（ユーザー指示）
              _fCloseSigT ? (function() {   // 確定浮き足残りの案内（基準ライン＝OS1の終値）2026-11-25
                var _c = _csClose(), _gap = _csGap(), _fs = { padding: "4px 8px", border: "1px solid #FDBA74", background: "#FFF7ED", borderRadius: 7, fontSize: 10.5, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" };
                var _btn = (_c != null && (_gap != null || !_fCloseSig)) ? React.createElement("button", { type: "button", onClick: _csApply, style: { padding: "1px 8px", fontSize: 10.5, fontWeight: 800, border: "1px solid #EA580C", background: "#fff", color: "#C2410C", borderRadius: 5, cursor: "pointer" } }, "OS1の終値（" + _c + "円）に合わせる") : null;
                return React.createElement("div", { style: _fs },
                  React.createElement("span", { style: { fontWeight: 800, color: "#C2410C" } }, "🕯 " + _SN_CLOSE_SIG),
                  React.createElement("span", { style: { color: "#78716C" } }, _fCloseSig ? "OS1の確定を待って必ず終値で入る・基準ライン＝OS1の終値・VAP値0・補正なし・確度はC/D" : "この記録はまだ従来の計算です（合わせると OS1の終値で入る計算になります）"),
                  _c == null ? React.createElement("span", { style: { color: "#B91C1C", fontWeight: 700 } }, "CAの1分足が読めないときは基準ラインにOS1の終値を手で入れてください") : null,
                  _btn);
              })() : null,
              (_kdOpen && !_fCloseSig) ? _common : null,   // 2026-11-20l 基準ラインはVAP値のすぐ上へ（Bはオレンジの箱のEP①の中）・VAP欄があるときの右の最終EPは撤去（ユーザー指示）
              !_kdOpen ? null : _kdBLike(fKakudo) ? React.createElement("div", { style: _boxS(c.bd, fKakudo === "F" ? _KAKUDO_COL.F.bg : "#FFF7ED") },
                React.createElement("div", { style: _rowS },
                  React.createElement("span", { style: { fontWeight: 700, color: "#78716C" } }, "割合"),
                  fKakudo === "F" ? React.createElement("span", { style: { fontWeight: 800, color: _KAKUDO_COL.F.fg, fontVariantNumeric: "tabular-nums" } }, "①" + _dSharesClamp(fDShares) + "株：②" + Math.max(0, 1000 - _dSharesClamp(fDShares)) + "株（" + _bRatioLbl(_fBR) + "・合計1000株）") : React.createElement(_BRatioCtl, { value: fBRatio, onChange: setFBRatio, def: _bRatioDef(data, fKakudo), kd: fKakudo }),   // 2026-12-07 F は株数欄（EP①の株数）から決まる
                  React.createElement(_BSplitLinkBtn, { data: data, save: save, kd: fKakudo === "F" ? "F" : undefined }),
                  React.createElement("span", { style: { fontSize: 10, color: "#78716C" } }, "想定損益＝EP①の損益×①の割合＋EP②の損益×②の割合（EP②が入らなければ0円）"),
                React.createElement("div", { style: { borderTop: "1px dashed " + c.bd, alignSelf: "stretch", width: "100%", height: 0 } }),   // 2026-11-20i 割合はEP①の上・点線で区切る（ユーザー指示）
                React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                  React.createElement("div", { style: _rowS },
                    React.createElement("span", { style: { fontWeight: 800, color: c.fg } }, "EP①（基準ライン）")),
                  _lvRow,
                  _adj1Row,
                  _vapRow),
                React.createElement("div", { style: { borderTop: "1px dashed " + c.bd, alignSelf: "stretch", width: "100%", height: 0 } }),
                _ceRow(true),
                // 2026-11-20w 推奨損切り値（ユーザー要望・Bだけ・目安の表示のみ＝損益計算には使わない）。許容損切り額 15,000円／1000株＝15円。
                //   ①②両方入った前提：損切り値（基準ライン比）＝①の割合×最終EP①＋②の割合×最終EP②（直上VAP）＋15円。直上VAPが無いときは①だけ入った前提＝最終EP①＋15÷①の割合。
                (function() {
                  var _lv = parseFloat(fLevelPrice), _hasLv = fLevelPrice !== "" && !isNaN(_lv);
                  if (_fAlpha == null || isNaN(_fAlpha)) return null;
                  var _w = (_fBR != null ? _fBR : 50) / 100, _allow = _SN_STOP_ALLOW_YEN / _SN_STOP_ALLOW_SH;
                  var _a2 = (fCeOn && fCeTopOn && _fCeTopRel != null) ? _fCeTopRel : null;
                  var _x = (_a2 != null) ? (_w * _fAlpha + (1 - _w) * _a2 + _allow) : (_w > 0 ? _fAlpha + _allow / _w : null);
                  if (_x == null) return null;
                  var _xr = Math.floor(_x * 10 + 1e-9) / 10;
                  var _tt = "許容損切り額 " + _SN_STOP_ALLOW_YEN.toLocaleString() + "円／" + _SN_STOP_ALLOW_SH + "株（＝" + _allow + "円）から逆算。" + (_a2 != null
                    ? "①②両方入った前提：①の割合" + Math.round(_w * 100) + "%×最終EP①（基準ライン" + (_fAlpha >= 0 ? "+" : "") + _fAlpha + "）＋②の割合" + Math.round((1 - _w) * 100) + "%×最終EP②（直上VAP・基準ライン" + (_a2 >= 0 ? "+" : "") + _a2 + "）＋" + _allow + "円"
                    : "直上VAPが無いので①だけ入った前提：最終EP①（基準ライン" + (_fAlpha >= 0 ? "+" : "") + _fAlpha + "）＋" + _allow + "円÷①の割合" + Math.round(_w * 100) + "%") + "＝基準ライン+" + (Math.round(_x * 100) / 100) + "円（小数は切り捨て）。損益の計算には使いません。";
                  return React.createElement("div", { title: _tt, style: { display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap", borderTop: "1px dashed " + c.bd, paddingTop: 6 } },
                    React.createElement("span", { style: { fontWeight: 800, color: "#B91C1C" } }, "🛑 推奨損切り値"),
                    React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#991B1B", fontVariantNumeric: "tabular-nums" } }, "基準ライン" + (_xr >= 0 ? "+" : "−") + Math.abs(_xr) + "円"),
                    _hasLv ? React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#7F1D1D", fontVariantNumeric: "tabular-nums" } }, "（株価 " + (Math.round((_lv + _xr) * 100) / 100) + "円）") : null,
                    React.createElement("span", { style: { fontSize: 10, color: "#78716C" } }, _a2 != null ? "①②両方入った前提・許容 " + _SN_STOP_ALLOW_YEN.toLocaleString() + "円/" + _SN_STOP_ALLOW_SH + "株" : "直上VAPなし＝①だけ入った前提・許容 " + _SN_STOP_ALLOW_YEN.toLocaleString() + "円/" + _SN_STOP_ALLOW_SH + "株"));
                })()))
              : fKakudo === "D" ? (function() {   // 2026-11-22 確度D＝Cの分割：①確定待ちor直上VAP＋②さらに上の直上VAP（指値・①を持っている間だけ待つ）
                  var cD = _KAKUDO_COL.D;
                  var _sdF = _fSplitForm ? _elSplitDef(_fVSig, _fAlpha) : null, _r2 = _sdF ? _epResolve(_sdF.sC, _sdF.aC) : null;
                  var _lv2 = parseFloat(fLevelPrice), _hasLv2 = fLevelPrice !== "" && !isNaN(_lv2);
                  var _in2Off = React.createElement("span", { title: "①が入った瞬間から（①が終値で入ったときは次の足から）①を持っている間に、①の約定値よりこの円数だけ上がったらその値で②をエントリーした扱い（指値）。届かなければ②は未エントリー（0円）。", style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 7px", borderRadius: 6, background: "#fff", border: "1px solid " + cD.bd, flexWrap: "wrap" } },
                    React.createElement("span", { style: { color: cD.fg, fontWeight: 700 } }, "EP①の約定値＋"),
                    React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid " + cD.bd, borderRadius: 4, overflow: "hidden" } },
                      React.createElement("input", { type: "text", inputMode: "decimal", value: fCe2Off, placeholder: "円",
                        onChange: function(e) { setFCe2Off(_toHankakuDecimal(e.target.value)); },
                        style: { padding: "2px 5px", fontSize: 12, fontWeight: 700, color: cD.fg, border: "none", outline: "none", background: "#fff", width: 48, textAlign: "right", boxSizing: "border-box" } }),
                      _stepBtn(function() { setFCe2Off(function(v) { return _ce2OffClamp((Number(v) || 0) + 1); }); }, function() { setFCe2Off(function(v) { return Math.max(1, (Number(v) || 0) - 1); }); })),
                    React.createElement("span", { style: { color: "#94A3B8" } }, "円"),
                    (function() { var _dv = _ce2OffDef(data); if (!_fCe2OffOk || Number(fCe2Off) === _dv) return null;
                      var _sub = { padding: "0 6px", fontSize: 9.5, fontWeight: 700, lineHeight: 1.5, border: "1px solid #D6D3D1", background: "#fff", color: "#78716C", borderRadius: 4, cursor: "pointer", whiteSpace: "nowrap" };
                      return React.createElement(React.Fragment, null,
                        React.createElement("button", { type: "button", title: "設定の初期値に戻す", onClick: function() { setFCe2Off(_dv); }, style: _sub }, "↺ " + _dv + "円"),
                        save ? React.createElement("button", { type: "button", title: "これからのDの初期値をこの円数にする（設定に保存）", onClick: function() { var v = _ce2OffClamp(fCe2Off); save(function(prev) { return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { ce2OffDef: v }) }); }); }, style: _sub }, "この円数を初期値に") : null); })(),
                    !_fCe2OffOk ? React.createElement("span", { style: { color: "#DC2626", fontWeight: 800, fontSize: 10 } }, "必須") : null);
                  // 2026-11-24 直上VAP②（株価）の入力欄。VAP補正は直上VAP①と同じ・①の約定値以下なら②は入らない
                  var _r1F = _sdF ? _epResolve(_sdF.sA, _sdF.aA) : null, _px1F = (_r1F && _r1F.epIdx >= 0 && _r1F.judge === "ok") ? Number(_r1F.px) : null;
                  var _le1F = _fCe2Top && _fCe2Rel != null && _px1F != null && !(_fCe2Rel > _px1F);
                  var _in2Top = React.createElement("span", { title: "①が入った瞬間から（①が終値で入ったときは次の足から）①を持っている間に、株価がここまで上がったらその値で②をエントリーした扱い（指値・VAP補正あり）。①の約定値以下なら②は入らない。OS5まで。",
                    style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", border: "1px solid " + cD.bd, borderRadius: 6, background: "#fff", fontSize: 11, flexWrap: "wrap" } },
                    React.createElement("span", { style: { color: cD.fg, fontWeight: 700 } }, "直上VAP②"),
                    React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid " + cD.bd, borderRadius: 4, overflow: "hidden" } },
                      React.createElement("input", { type: "text", inputMode: "decimal", value: fCe2TopPx, placeholder: "株価",
                        onChange: function(e) { setFCe2TopPx(_toHankakuDecimal(e.target.value)); },
                        style: { padding: "2px 5px", fontSize: 12, fontWeight: 700, color: cD.fg, border: "none", outline: "none", background: "#fff", width: 70, textAlign: "right", boxSizing: "border-box" } }),
                      _stepBtn(function() { _ce2TopStep(1); }, function() { _ce2TopStep(-1); })),
                    React.createElement("span", { style: { color: "#94A3B8" } }, "円"),
                    _fCe2Rel != null ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: _le1F ? "#B91C1C" : "#64748B" } },
                      "＝基準ライン" + (function() { var _r = Math.round((Number(fCe2TopPx) - Number(fLevelPrice)) * 100) / 100; return (_r >= 0 ? "+" : "") + _r + (_fCe2Rel !== _r ? "（補正後 " + (_fCe2Rel >= 0 ? "+" : "") + _fCe2Rel + "）" : ""); })() + (_le1F ? "（①の約定値以下）" : ""))
                      : (fCe2TopPx !== "" && (fLevelPrice === "" || fLevelPrice == null)) ? React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#B91C1C" } }, "基準ラインが必要") : null,
                    !_fCe2TopOk ? React.createElement("span", { style: { color: "#DC2626", fontWeight: 800, fontSize: 10 } }, "必須") : null);
                  var _segB = function(v, lbl) { var on = fCe2Mode === v; return React.createElement("button", { type: "button", key: v, onClick: function() { setFCe2Mode(v); },
                    style: { padding: "2px 9px", fontSize: 11, fontWeight: 700, border: "none", borderLeft: v === "off" ? "1px solid " + cD.bd : "none", background: on ? cD.fg : "#fff", color: on ? "#fff" : cD.fg, cursor: "pointer" } }, lbl); };
                  var _modeSeg = React.createElement("span", { style: { display: "inline-flex", border: "1px solid " + cD.bd, borderRadius: 6, overflow: "hidden" } }, _segB("top", "直上VAP②"), _segB("off", "EP①＋〇円"));
                  var _in2 = _fCe2Top ? _in2Top : _in2Off;
                  var _res2 = !_sdF ? null : (_r2 && _r2.judge === "ok" && _r2.epIdx >= 0)
                    ? React.createElement("span", { style: { fontSize: 11, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "→ 最終EP② ",
                        React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#1E3A8A", fontVariantNumeric: "tabular-nums" } }, _hasLv2 ? String(Math.round((_lv2 + _sdF.aC) * 100) / 100) : "—"), "円",
                        React.createElement("span", { style: { color: cD.fg, marginLeft: 6 } }, "OS" + (_r2.epIdx + 1) + "で約定" + (_fCe2Top ? "（直上VAP②）" : "（①" + (function() { var _r1 = _epResolve(_sdF.sA, _sdF.aA); return (_r1 && _hasLv2) ? " " + (Math.round((_lv2 + Number(_r1.px)) * 100) / 100) + "円" : ""; })() + "＋" + Number(fCe2Off) + "円）")))
                    : React.createElement("span", { style: { fontSize: 11, color: _sdF.le1 ? "#B91C1C" : cD.fg, fontWeight: 700 } }, _sdF.le1 ? "→ 直上VAP②が①の約定値以下なので入らず（②は未エントリー＝0円）" : "→ ①を持っている間に届かず（②は未エントリー＝0円）");
                  var _stopEl = (function() {   // 推奨損切り値（Bと同じ式・①＝直上VAP）2026-11-22
                    if (_fAlpha == null || isNaN(_fAlpha)) return null;
                    var _w = (_fBR != null ? _fBR : 50) / 100, _allow = _SN_STOP_ALLOW_YEN / _SN_STOP_ALLOW_SH;
                    var _a1 = (fCeOn && fCeTopOn && _fCeTopRel != null) ? _fCeTopRel : _fAlpha, _a2 = _fCe2Top ? ((_fCe2Rel != null && _fCe2Rel > _a1) ? _fCe2Rel : null) : (_fCe2OffOk ? Math.round((_a1 + Number(fCe2Off)) * 100) / 100 : null);   // ②＝①＋〇円 2026-11-22b／直上VAP②（①以下なら①だけ前提）2026-11-24
                    var _x = (_a2 != null) ? (_w * _a1 + (1 - _w) * _a2 + _allow) : (_w > 0 ? _a1 + _allow / _w : null);
                    if (_x == null) return null;
                    var _xr = Math.floor(_x * 10 + 1e-9) / 10;
                    var _tt = "許容損切り額 " + _SN_STOP_ALLOW_YEN.toLocaleString() + "円／" + _SN_STOP_ALLOW_SH + "株（＝" + _allow + "円）から逆算。" + (_a2 != null
                      ? "①②両方入った前提：①の割合" + Math.round(_w * 100) + "%×最終EP①（" + (_a1 === _fAlpha ? "最終EP" : "直上VAP") + "・基準ライン" + (_a1 >= 0 ? "+" : "") + _a1 + "）＋②の割合" + Math.round((1 - _w) * 100) + "%×最終EP②（" + (_fCe2Top ? "直上VAP②" : "①＋" + Number(fCe2Off) + "円") + "・基準ライン" + (_a2 >= 0 ? "+" : "") + _a2 + "）＋" + _allow + "円"
                      : "EP②が無いので①だけ入った前提：最終EP①（基準ライン" + (_a1 >= 0 ? "+" : "") + _a1 + "）＋" + _allow + "円÷①の割合" + Math.round(_w * 100) + "%") + "＝基準ライン+" + (Math.round(_x * 100) / 100) + "円（小数は切り捨て）。損益の計算には使いません。";
                    return React.createElement("div", { title: _tt, style: { display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap", borderTop: "1px dashed " + cD.bd, paddingTop: 6 } },
                      React.createElement("span", { style: { fontWeight: 800, color: "#B91C1C" } }, "🛑 推奨損切り値"),
                      React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#991B1B", fontVariantNumeric: "tabular-nums" } }, "基準ライン" + (_xr >= 0 ? "+" : "−") + Math.abs(_xr) + "円"),
                      _hasLv2 ? React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#7F1D1D", fontVariantNumeric: "tabular-nums" } }, "（株価 " + (Math.round((_lv2 + _xr) * 100) / 100) + "円）") : null,
                      React.createElement("span", { style: { fontSize: 10, color: "#78716C" } }, (_a2 != null ? "①②両方入った前提" : "EP②なし＝①だけ入った前提") + "・許容 " + _SN_STOP_ALLOW_YEN.toLocaleString() + "円/" + _SN_STOP_ALLOW_SH + "株"));
                  })();
                  var _dash = function() { return React.createElement("div", { style: { borderTop: "1px dashed " + cD.bd, alignSelf: "stretch", width: "100%", height: 0 } }); };
                  return React.createElement("div", { style: _boxS(cD.bd, cD.bg) },
                    React.createElement("div", { style: _rowS },
                      React.createElement("span", { style: { fontWeight: 700, color: "#78716C" } }, "割合"),
                      React.createElement(_BRatioCtl, { value: fBRatio, onChange: setFBRatio, def: _bRatioDef(data, "D"), kd: "D" }),
                      React.createElement(_BSplitLinkBtn, { data: data, save: save, kd: "D" }),
                      React.createElement("span", { style: { fontSize: 10, color: "#78716C" } }, "想定損益＝EP①の損益×①の割合＋EP②の損益×②の割合（EP②が入らなければ0円）")),
                    _dash(),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                      React.createElement("div", { style: _rowS }, React.createElement("span", { style: { fontWeight: 800, color: "#0E7490" } }, _fCloseSig ? "EP①（OS1の確定待ち＝終値で入る）" : "EP①（確定待ちor直上VAP）"), _fCloseSig ? null : _topP[0], _fCloseSig ? null : _cwLine),
                      _lvRow,
                      _adj1Row,
                      _vapRow,
                      (_topP[1] || _topP[2]) ? React.createElement("div", { style: _rowS }, _topP[1], _topP[2]) : null,
                      _topP[3] ? React.createElement("div", { style: _rowS }, _topP[3]) : null),
                    _dash(),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                      React.createElement("div", { style: _rowS }, React.createElement("span", { style: { fontWeight: 800, color: cD.fg } }, "EP②"),
                        _fCe2CanTop ? React.createElement("span", { style: { display: "inline-flex", gap: 4, marginLeft: 6 } }, [[false, "直上VAP②"], [true, "EP①の約定値＋〇円"]].map(function(o) {
                          var on = fCe2UseOff === o[0];
                          return React.createElement("button", { key: String(o[0]), type: "button", onClick: function() { setFCe2UseOff(o[0]); }, style: { padding: "3px 10px", fontSize: 11, fontWeight: 800, borderRadius: 14, cursor: "pointer", border: "1px solid " + (on ? cD.fg : "#D6D3D1"), background: on ? cD.fg : "#fff", color: on ? "#fff" : "#57534E" } }, o[1]);
                        })) : React.createElement("span", { style: { fontWeight: 800, color: cD.fg } }, "（EP①の約定値＋〇円）")),
                      React.createElement("div", { style: _rowS }, _in2),
                      (_fCe2Top && fCe2TopPx !== "") ? _ep2AdjEl(fCe2TopPx) : null,   // 2026-11-26 EP②の補正
                      _res2 ? React.createElement("div", { style: _rowS }, _res2) : null),
                    _stopEl);
                })()
              : React.createElement(React.Fragment, null,
                  _lvRow,
                  _vapRow,
                  fCeOn ? React.createElement("div", { style: _boxS("#67E8F9", "#F0FDFF") }, _ceRow(false)) : null),
              null);   // 2026-11-20e VAPメモは廃止（ユーザー指示・保存済みの signal.alphaMemo は消さない）
          })(),
          React.createElement("div", { style: { fontSize: 10, color: "#64748B", fontWeight: 600, margin: "0 0 6px 2px", lineHeight: 1.4 } }, "※5分足の場合、EPまでは5分足基準、EPからは1分足基準"),
          React.createElement("div", { style: { marginTop: 0, marginBottom: 8, padding: "8px 10px", border: "1px solid #FDBA74", borderRadius: 8, background: "#FFFBF5" } },
          React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "nowrap", alignItems: "stretch", overflowX: "auto" } },
            _legCol("OS1", _fRoleOf(0), [
              _row("高値", _uIn(fOsVal, setFOsVal)),
              _row("確定値", _sIn(fOsConfVal, setFOsConfVal, fOsConfSign, setFOsConfSign, _oscSignedRef)),
              _nxRow(0)
            ]),
            _legCol("OS2", _fRoleOf(1), [
              _row("高値", _sIn(fOs2High, setFOs2High, fOs2HighSign, setFOs2HighSign, _os2hSignedRef)),
              _row("確定値", _sIn(fOs2Conf, setFOs2Conf, fOs2ConfSign, setFOs2ConfSign, _os2cSignedRef)),
              _nxRow(1)
            ]),
            _legCol("OS3", _fRoleOf(2), [
              _row("高値", _sIn(fOs3High, setFOs3High, fOs3HighSign, setFOs3HighSign, _os3hSignedRef)),
              _row("確定値", _sIn(fOs3Conf, setFOs3Conf, fOs3ConfSign, setFOs3ConfSign, _os3cSignedRef)),
              _nxRow(2)
            ])
          ),
          React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "nowrap", alignItems: "stretch", overflowX: "auto", marginTop: 6 } },
            _legCol("OS4", _fRoleOf(3), [
              _row("高値", _sInH(fHoldHighVal, setFHoldHighVal, fHoldHighSign, setFHoldHighSign, _hhSignedRef)),
              _row("確定値", _sInH(fHoldWidthVal, setFHoldWidthVal, fHoldWidthSign, setFHoldWidthSign, _hwSignedRef, _hwAfter)),
              _nxRow(3)
            ]),
            _legCol("OS5", _fRoleOf(4), [
              _row("高値", _sInH(fHold2HighVal, setFHold2HighVal, fHold2HighSign, setFHold2HighSign, _h2hSignedRef)),
              _row("確定値", _sInH(fHold2WidthVal, setFHold2WidthVal, fHold2WidthSign, setFHold2WidthSign, _h2wSignedRef, _h2wAfter))
            ])
          ),
          React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" } }, _eChip, _epPnlChip,
            _ef.judge === "miss" ? React.createElement("span", { style: { fontSize: 10, color: "#999" } }, "E未達のためH1/H2・実現損益は不要") : null,
            // 2026-11-26 実エントリー「あり」で高値がEPと同値の足があるとき：同値で約定したか（ユーザー指示・初期は「した」）
            (fEntered === true && _ef.alpha != null && [_ef.o1, _ef.o2, _ef.o3].some(function(v) { return v != null && Number(v) === Number(_ef.alpha); })) ? React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", border: "1px solid #FCD34D", background: "#FFFBEB", borderRadius: 6, fontSize: 11 } },
              React.createElement("span", { style: { fontWeight: 800, color: "#92400E" } }, "同値で約定"),
              [[true, "した"], [false, "しなかった"]].map(function(o) {
                var on = (fEqFill !== false) === o[0];
                return React.createElement("button", { key: String(o[0]), type: "button", onClick: function() { setFEqFill(o[0]); }, style: { padding: "1px 9px", fontSize: 11, fontWeight: 800, borderRadius: 12, cursor: "pointer", border: "1px solid " + (on ? "#B45309" : "#D6D3D1"), background: on ? "#B45309" : "#fff", color: on ? "#fff" : "#57534E" } }, o[1]);
              })) : null)
          )
        );
      })() : React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 16, marginTop: 4, marginBottom: 4, flexWrap: "wrap" } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
          React.createElement("span", { style: { fontSize: 12, color: "#666", fontWeight: 600 } }, "OS値（基準ライン比）"),
          React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 6, overflow: "hidden" } },
            React.createElement("input", {
              type: "text", inputMode: "numeric", step: "1", min: "0",
              value: fOsVal,
              onChange: function(e) { setFOsVal(_toHankakuNum(e.target.value)); },
              placeholder: "0",
              style: { padding: "9px 10px", border: "none", outline: "none", background: "#fff", width: 80, textAlign: "right", fontSize: 13, boxSizing: "border-box" }
            }),
            _stepBtn(
              function() { setFOsVal(function(v) { return String((Number(v)||0) + 1); }); },
              function() { setFOsVal(function(v) { return String(Math.max(0, (Number(v)||0) - 1)); }); }
            )
          ),
          React.createElement("span", { style: { fontSize: 12, color: "#888" } }, "円")
        ),
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
          React.createElement("span", { style: { fontSize: 12, color: "#666", fontWeight: 600 } }, "確定値（基準ライン比）"),
          React.createElement("div", {
            style: { display: "flex", alignItems: "center", border: "1px solid " + (fOsConfSign === "+" ? "#C0392B" : fOsConfSign === "-" ? "#1E8449" : "#ccc"), borderRadius: 6, overflow: "hidden" }
          },
            React.createElement("button", {
              onClick: function() {
                var newSign = fOsConfSign === "+" ? "-" : (fOsConfSign === "-" ? null : "+");
                setFOsConfSign(newSign);
              },
              style: { padding: "5px 10px", fontSize: 13, fontWeight: fOsConfSign ? 700 : 400,
                border: "none", borderRight: "1px solid " + (fOsConfSign === "+" ? "#C0392B" : fOsConfSign === "-" ? "#1E8449" : "#ccc"),
                background: fOsConfSign === "+" ? "#FCEBEB" : fOsConfSign === "-" ? "#EAF3DE" : "#f5f4f0",
                color: fOsConfSign === "+" ? "#C0392B" : fOsConfSign === "-" ? "#1E8449" : "#999",
                cursor: "pointer", minWidth: 36, flexShrink: 0 }
            }, fOsConfSign === "+" ? "↑" : fOsConfSign === "-" ? "↓" : "↕"),
            React.createElement("input", {
              type: "text", inputMode: "numeric", step: "1",
              value: fOsConfVal,
              onChange: function(e) { var v = _toHankakuNum(e.target.value); setFOsConfVal(v); if ((Number(v) || 0) === 0) setFOsConfSign(null); },
              placeholder: "0",
              style: { border: "none", outline: "none", padding: "5px 8px", fontSize: 13, background: "#fff", width: 80, textAlign: "right", boxSizing: "border-box" }
            }),
            _stepBtn(
              function() { _applySigned(_oscSignedRef, 1, "+", "-", setFOsConfVal, setFOsConfSign); },
              function() { _applySigned(_oscSignedRef, -1, "+", "-", setFOsConfVal, setFOsConfSign); }
            )
          ),
          React.createElement("span", { style: { fontSize: 12, color: "#888" } }, "円")
        )
      ),
      
      isV2Form ? null : React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 } },
        React.createElement("span", { style: { fontSize: 12, color: "#666", fontWeight: 700, whiteSpace: "nowrap" } }, "結果"),
        React.createElement("div", { style: { display: "flex", gap: 4 } },
          [["○ 成功", "ok", "#C0392B", "#FCEBEB"], ["△ 引き分け", "draw", "#6B7280", "#F3F4F6"], ["× 失敗", "ng", "#1E8449", "#EAF3DE"], ["ー E基準未達", "miss", "#B45309", "#FEF3C7"]].map(function(kv) {
            var on = fResult === kv[1];
            return React.createElement("button", {
              key: kv[1],
              onClick: function() { setFResult(kv[1]); if (kv[1] === "ng") { setFPlanSign("-"); } else if (kv[1] === "ok") { setFPlanSign("+"); } },
              style: {
                padding: "4px 8px", fontSize: 11, fontWeight: 600,
                border: on ? "1.5px solid " + kv[2] : "1px solid #ddd",
                background: on ? kv[3] : "#fff",
                color: on ? kv[2] : "#555",
                borderRadius: 5, cursor: "pointer"
              }
            }, kv[0]);
          })
        )
      ),
      
      React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "stretch", flexWrap: "wrap", marginBottom: 8 } },   // 2026-11-20q EP・H1・H2 を横並び（ユーザー指示）
      React.createElement("div", { style: { flex: "1 1 0", minWidth: 210, display: "flex", flexDirection: "column" } },
      React.createElement("div", { style: Object.assign({}, SH_, { display: "flex", alignItems: "center", gap: 8 }) },
        "EP" + (_epFormState && _epFormState.epIdx >= 0 ? "（＝OS" + (_epFormState.epIdx + 1) + "）" : "")
      ),
      React.createElement("div", { style: { flex: 1, marginBottom: 0, padding: "8px 10px", borderRadius: 6, background: "#F8F9FA", border: "1px solid #e5e5e5" } },
      React.createElement("div", { style: { marginBottom: 0 } },
        React.createElement("div", { style: { fontSize: 12, color: "#666", fontWeight: 600, marginBottom: 4 } }, "EP損益（" + _fKLbl + "）"),
        _fMiss ? _fMissEl : (function() {
          // v2はEP足から直接計算した値を表示（fPlan経由にしない＝上のEPチップと同じ単一の式）。
          // 2026-07-29d 条件を epIdx>0（EP=OS2/3のみ）→ epIdx>=0 へ。EP=OS1だけがfPlanフォールバックのままで、
          //   予定損益effectの旧式（ラインで約定＝-(高値−α)×100）がそのままこの欄に出ていた（例: α5・高値21・終値14で−1600円／正しくは−900円）。
          var _useV2P = isV2Form && _epFormState && _epFormState.epIdx >= 0 && _fAlpha != null && _epFormState.epHigh != null;
          var _pvV2 = null;
          if (_useV2P) {
            var _dfV2 = _epFormState.epHigh - _fAlpha;
            // 2026-07-29 上のEPチップと同じく終値(epConf)基準へ一本化。旧式 -(高値−α)×100 は
            //   ラインで約定する前提で、保存後の表・集計（撤退足の終値ベース）と必ずズレていた。
            _pvV2 = (_epFormState.epConf != null) ? Math.round((_epFormState.px - _epFormState.epConf) * 100 * _fKf) : (_dfV2 >= _fCutLine ? -Math.round(_dfV2 * 100 * _fKf) : null);   // 表示は1000株換算 2026-11-20s
          }
          var _bspP = (_useV2P && _kdSplit(fKakudo)) ? _elBSplitStage(_fVSig, _fAlpha, _fCutLine, 0) : null;   /* 2026-11-20z4 ①のEP足を起点に足ごと */   // 2026-11-20n Bは ①＋②＝合計
          if (_bspP) return _elBSumNode(_bspP, "hissan", true);
          var _sgnP = _useV2P ? (_pvV2 == null ? null : _pvV2 > 0 ? "+" : _pvV2 < 0 ? "-" : null) : fPlanSign;
          var _txtP = _useV2P
            ? (_pvV2 == null ? "—" : _pvV2 === 0 ? "0円" : (_pvV2 > 0 ? "+" : "−") + Math.abs(_pvV2).toLocaleString() + "円")
            : (fPlan === "0" ? "0円" : fPlan ? (fPlanSign === "-" ? "−" : "+") + (Number(fPlan) * _fKf).toLocaleString() + "円" : "—");
          return React.createElement("span", {
            style: {
              display: "inline-block", padding: "5px 14px",
              fontSize: 15, fontWeight: 800,
              color: _sgnP === "+" ? "#C0392B" : _sgnP === "-" ? "#1E8449" : "#555",
              background: _sgnP === "+" ? "#FCEBEB" : _sgnP === "-" ? "#EAF3DE" : "#f5f5f5",
              borderRadius: 6, border: "1px solid " + (_sgnP === "+" ? "#F5B7B1" : _sgnP === "-" ? "#A9DFBF" : "#ddd"),
              minWidth: 80, textAlign: "right"
            }
          }, _txtP);
        })()
      )
      )),   // メモ欄は撤去 2026-11-20q（保存済みの signal.rationale は消さない）

      _fHideHold ? null : React.createElement("div", { style: { flex: "1 1 0", minWidth: 210, display: "flex", flexDirection: "column" } }, React.createElement("div", { style: Object.assign({}, SH_, { display: "flex", alignItems: "center", gap: 8 }) },
        "H１" + (_epFormState && _epFormState.epIdx >= 0 ? "（＝OS" + (_epFormState.epIdx + 2) + "）" : "")
      ),
      React.createElement("div", {
        style: { flex: 1, marginBottom: 0, padding: "8px 10px", borderRadius: 6, background: "#F8F9FA", border: "1px solid #e5e5e5" }
      },

        React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap" } },
          React.createElement("div", null,
            React.createElement("div", { style: { fontSize: 11, color: "#666", fontWeight: 600, marginBottom: 4 } },
              "結果損益",
              React.createElement("span", { style: { fontSize: 10, color: "#aaa", marginLeft: 4, fontWeight: 400 } }, _fKLbl)),
            _fMiss ? _fMissEl : _fPlanStopNow ? React.createElement("span", { style: { display: "inline-block", padding: "5px 14px", fontSize: 14, fontWeight: 800, color: "#6B7280", background: "#F3F4F6", borderRadius: 6, border: "1px solid #ddd", minWidth: 80, textAlign: "center" } }, "損切り済") : fHoldExp === "×" ? _fHoldXEl : (_kdSplit(fKakudo) && _elBSplitStage(_fVSig, _fAlpha, _fCutLine, 1)) ? _elBSumNode(_elBSplitStage(_fVSig, _fAlpha, _fCutLine, 1), "hissan", true) : React.createElement("span", {
              style: {
                display: "inline-block", padding: "5px 14px",
                fontSize: 14, fontWeight: 800,
                color: fHoldPnlSign === "+" ? "#C0392B" : fHoldPnlSign === "-" ? "#1E8449" : "#555",
                background: fHoldPnlSign === "+" ? "#FCEBEB" : fHoldPnlSign === "-" ? "#EAF3DE" : "#f5f5f5",
                borderRadius: 6, border: "1px solid " + (fHoldPnlSign === "+" ? "#F5B7B1" : fHoldPnlSign === "-" ? "#A9DFBF" : "#ddd"),
                minWidth: 80, textAlign: "right"
              }
            }, fHoldPnlVal === "0" ? "0円" : fHoldPnlVal ? (fHoldPnlSign === "-" ? "−" : "+") + (Number(fHoldPnlVal) * _fKf).toLocaleString() + "円" : "—")
          ),
          React.createElement("div", null,
            React.createElement("div", { style: { fontSize: 11, color: "#666", fontWeight: 600, marginBottom: 4 } }, "損益変化"),
            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } },
              [["○ 利益+", "yes", "#922B21", "#F7C1C1"], ["△ 利益-", "mid", "#C0392B", "#FCEBEB"], ["ー 変化なし", "none", "#6B7280", "#F3F4F6"], ["× 損失", "no", "#1E8449", "#EAF3DE"], ["未達", "miss", "#7C3AED", "#F5F3FF"], ["撤退", "withdraw", "#6B7280", "#F3F4F6"]].map(function(kv) {
                var on = fHoldProfit === kv[1];
                return React.createElement("button", {
                  key: kv[1],
                  onClick: function() { setFHoldProfit(on ? null : kv[1]); },
                  style: {
                    width: 66, boxSizing: "border-box", textAlign: "center", whiteSpace: "nowrap",
                    padding: "4px 3px", fontSize: 11, fontWeight: 700, borderRadius: 5, cursor: "pointer",
                    border: on ? "1.5px solid " + kv[2] : "1px solid #ddd",
                    background: on ? kv[3] : "#fff",
                    color: on ? kv[2] : "#aaa"
                  }
                }, kv[0]);
              })
            )
          )
        )
      )),   // H1メモ欄は撤去 2026-11-20q

      _fH2Hidden ? null : React.createElement("div", { style: { flex: "1 1 0", minWidth: 210, display: "flex", flexDirection: "column" } }, React.createElement("div", { style: Object.assign({}, SH_, { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }) },
        "H２" + (_epFormState && _epFormState.epIdx >= 0 ? "（＝OS" + (_epFormState.epIdx + 3) + "）" : ""),
        _fH2NonConsider ? React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: "#B45309", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 5, padding: "2px 8px", whiteSpace: "nowrap" } }, "※H１までE基準未達のため、非考慮") : null
      ),
      React.createElement("div", {
        style: { flex: 1, marginBottom: 0, padding: "8px 10px", borderRadius: 6, background: "#F4F6F8", border: "1px solid " + (fHold2Exp === "×" ? "#e3c9c9" : "#cfe0d2") }
      },

        React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap" } },
          React.createElement("div", null,
            React.createElement("div", { style: { fontSize: 11, color: "#666", fontWeight: 600, marginBottom: 4 } },
              "結果損益",
              React.createElement("span", { style: { fontSize: 10, color: "#aaa", marginLeft: 4, fontWeight: 400 } }, _fKLbl)),
            _fMiss ? _fMissEl : (_fPlanStopNow || _fH1StopNow) ? React.createElement("span", { style: { display: "inline-block", padding: "5px 14px", fontSize: 14, fontWeight: 800, color: "#6B7280", background: "#F3F4F6", borderRadius: 6, border: "1px solid #ddd", minWidth: 80, textAlign: "center" } }, "損切り済") : fHold2Exp === "×" ? _fHoldXEl : (_kdSplit(fKakudo) && _elBSplitStage(_fVSig, _fAlpha, _fCutLine, 2)) ? _elBSumNode(_elBSplitStage(_fVSig, _fAlpha, _fCutLine, 2), "hissan", true) : React.createElement("span", {
              style: {
                display: "inline-block", padding: "5px 14px",
                fontSize: 14, fontWeight: 800,
                color: fHold2PnlSign === "+" ? "#C0392B" : fHold2PnlSign === "-" ? "#1E8449" : "#555",
                background: fHold2PnlSign === "+" ? "#FCEBEB" : fHold2PnlSign === "-" ? "#EAF3DE" : "#f5f5f5",
                borderRadius: 6, border: "1px solid " + (fHold2PnlSign === "+" ? "#F5B7B1" : fHold2PnlSign === "-" ? "#A9DFBF" : "#ddd"),
                minWidth: 80, textAlign: "right"
              }
            }, fHold2PnlVal === "0" ? "0円" : fHold2PnlVal ? (fHold2PnlSign === "-" ? "−" : "+") + (Number(fHold2PnlVal) * _fKf).toLocaleString() + "円" : "—")
          ),
          React.createElement("div", null,
            React.createElement("div", { style: { fontSize: 11, color: "#666", fontWeight: 600, marginBottom: 4 } }, "損益変化", React.createElement("span", { style: { fontSize: 10, color: "#aaa", marginLeft: 4, fontWeight: 400 } }, "（H１比）")),
            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } },
              [["○ 利益+", "yes", "#922B21", "#F7C1C1"], ["△ 利益-", "mid", "#C0392B", "#FCEBEB"], ["ー 変化なし", "none", "#6B7280", "#F3F4F6"], ["× 損失", "no", "#1E8449", "#EAF3DE"], ["未達", "miss", "#7C3AED", "#F5F3FF"], ["撤退", "withdraw", "#6B7280", "#F3F4F6"]].map(function(kv) {
                var on = fHold2Profit === kv[1];
                return React.createElement("button", {
                  key: kv[1],
                  onClick: function() { setFHold2Profit(on ? null : kv[1]); },
                  style: {
                    width: 66, boxSizing: "border-box", textAlign: "center", whiteSpace: "nowrap",
                    padding: "4px 3px", fontSize: 11, fontWeight: 700, borderRadius: 5, cursor: "pointer",
                    border: on ? "1.5px solid " + kv[2] : "1px solid #ddd",
                    background: on ? kv[3] : "#fff",
                    color: on ? kv[2] : "#aaa"
                  }
                }, kv[0]);
              })
            )
          )
        )
      ))),   // Hold2メモ欄は撤去 2026-11-20q／横並びの行を閉じる


      React.createElement("div", { style: Object.assign({}, SH_, { display: "flex", alignItems: "center", gap: 6 }) }, "実エントリー",
        _fSelOutCand ? React.createElement("span", { title: "その日の選定銘柄ではない銘柄の記録（自動・合計に算入しない）。見送り・スルーは選定銘柄の集計に入れない", style: { fontSize: 10, fontWeight: 800, color: "#C2410C", background: "#FFEDD5", border: "1px solid #FDBA74", borderRadius: 4, padding: "0 6px", textTransform: "none", letterSpacing: 0 } }, "選定外") : null),   // 2026-12-02b
      React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" } },
        // 4択（2026-07-06→2026-07-14c 要審議追加）: あり/見送り/スルー/要審議。スルー=entered:false＋passThrough:true＝常に不算入（灰色・分析からも除外）。要審議=entered:false＋review:true＝無エントリー・2026-07-18gで合計にも算入（見送りと同じ）・分析母数にも算入（ピンク）。
        (_fSelOutCand ? [["あり", "y"], ["選定外のためEできず", "n"], ["スルー", "t"]] : [["あり", "y"], ["見逃し", "m"], ["見送り", "n"], ["スルー", "t"]]).map(function(kv) {   // 2026-12-02c 選定外の銘柄は3択（見逃し・見送りは無い）   // 2026-11-29f 要審議は下のチェック欄へ   // 2026-11-29e 5択（見送り＝自信がなくやめた／見逃し＝気づかなかった）
          var label = kv[0], mode = kv[1];
          var _dis = mode === "m" && _fSelOutCand;   // 選定外の銘柄では見逃しは選べない 2026-12-02b
          var on = !_dis && fEntPicked && (mode === "y" ? (fEntered && !fThru) : (mode === "n" ? (_fSkipOn && (!fMissed || _fSelOutCand)) : (mode === "m" ? (_fSkipOn && fMissed) : fThru === true)));
          // 2026-10-18b 見送りと要審議も同時に付けられる（ユーザー要望）＝要審議が点いている間は見送りも押すたびにオン/オフ（fRevSkip）。見送りが点いた状態で要審議を押すと見送りは残る。
          // 2026-10-18 スルーと要審議は同時に付けられる（ユーザー要望）＝この2つは押すたびにオン/オフ。あり・見送りを押すと両方外れる。両方外すと見送り。集計はスルー優先（不算入）。
          var thruSel = mode === "t" && on;
          var reviewSel = mode === "r" && on;
          return React.createElement("button", {
            key: label,
            disabled: _dis,
            onClick: function() {
              if (_dis) return;
              setFEntPicked(true);
              var _m00 = mode;
              if (mode === "m" || mode === "n") setFMissed(mode === "m");
              var _m0 = mode; if (mode === "m") mode = "n";   // 見逃しは見送りと同じ動き（missed だけ違う）
              // スルー選択で下の算入チェック（合計算入・データ算入）を自動で外す＝スルーは合計・分析とも常に不算入なので見た目も合わせる（ユーザー要望 2026-07-22g）。スルーから他へ戻すときは既定（候補ならデータのみ＝合計OFF/データON、それ以外はON/ON）へ復帰＝あり記録を誤って除外したまま保存しないように。
              var _thNext = mode === "t";   // 押した後のスルー状態
              if (_thNext && !fThru) { setFIncl(false); setFInclData(false); }
              else if (!_thNext && fThru) { setFIncl(_indDataOnlyCand ? false : true); setFInclData(true); }
              if (mode === "y") { setFEntered(true); setFThru(false); }
              else if (mode === "n") { setFEntered(false); setFThru(false); setFItemId(null); }
              else { setFEntered(false); setFThru(true); setFItemId(null); }
              mode = _m00;
            },
            title: (_fSelOutCand && mode === "n") ? "エントリーしたかったが、選定外の銘柄のためできなかった記録（理由は要らない）" : mode === "t" ? "エントリーの可能性を認識したうえで、失敗する可能性が高いと考えてやめた記録＝合計・データ分析に算入しない（一覧では灰色表示）" : mode === "n" ? "エントリーしたかったが、自信がなくてやめた記録＝仮想損益で合計・データ分析に算入" : mode === "m" ? "そもそも気づかなかった記録＝仮想損益で合計・データ分析に算入" : (mode === "r" ? "判断を保留する記録＝見送りと同じく合計損益・データ分析に算入する（一覧ではピンク表示で区別）" : null),
            style: {
              padding: "8px 14px", fontSize: 13, fontWeight: 600,
              border: on ? (reviewSel ? "1.5px solid #BE185D" : (thruSel ? "1.5px solid #475569" : "1.5px solid #1a1a1a")) : "1px solid #ddd",
              background: on ? (reviewSel ? "#DB2777" : (thruSel ? "#64748B" : "#1a1a1a")) : "#fff",
              opacity: _dis ? 0.35 : 1,
              color: on ? "#fff" : "#555",
              borderRadius: 6, cursor: _dis ? "not-allowed" : "pointer", flex: 1, minWidth: 64
            }
          }, label);
        })
      ),
      React.createElement("div", { style: { margin: "-2px 0 8px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } },
        React.createElement("label", { title: "判断を保留して、あとで見直したい記録の印（合計の扱いは上の4択で決まる）", style: { display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11.5, fontWeight: 800, color: "#DB2777", cursor: "pointer", whiteSpace: "nowrap", padding: "2px 6px" } },
          "要審議", React.createElement("input", { type: "checkbox", checked: fReview === true, onChange: function() { setFReview(!fReview); }, style: { margin: "0 0 0 2px", cursor: "pointer" } })),   // 要審議はチェック欄 2026-11-29f
        !fEntered ? _fKikiChip("miss") : null),   // 🛡 危機一髪（スルー／見逃し）実エントリーの選択肢の真下 2026-11-29c
      // 見送りの理由（2026-08-12）: 見送り＝あり/スルー/要審議のどれでもない既定状態のときだけ出す。
      // 必須は_skipMemoReq（新規かつ選定外でない）のときだけ＝編集と、日替わり銘柄の選定外は任意。
      (_fSkipOn && !_fSelOutCand) ? React.createElement(React.Fragment, null,   // 選定外のためEできず は理由欄を出さない 2026-12-02c
        // 2026-11-29c 説明の文（見送り＝合計・分析に算入…）は撤去（ユーザー指示）
        React.createElement("div", { style: SH_ }, _fMw + "の理由",
          _skipMemoReq ? React.createElement("span", { style: { color: "#DC2626", fontWeight: 800, marginLeft: 5, fontSize: 10 } }, "必須")
            : (_skipOptReason ? React.createElement("span", { style: { color: "#6B7280", fontWeight: 700, marginLeft: 5, fontSize: 10 } }, "任意（" + _skipOptReason + "）") : null),
          React.createElement("span", { style: { color: "#6B7280", fontWeight: 600, marginLeft: 6, fontSize: 10 } }, "複数選択できます")),
        // ①選択肢（マスター＝custom.skipReasons）。追加/改名/削除/ドラッグ並べ替えは応用αの根拠選択肢と同方式 2026-08-18。
        (function() {
          var _skRsnM = (data && data.custom && Array.isArray(data.custom.skipReasons)) ? data.custom.skipReasons : _DEF_SKIP_REASONS;
          var _skRsns = (fSkipRsnOrder && fSkipRsnOrder.list) ? fSkipRsnOrder.list : _skRsnM;   // ドラッグ中は並びプレビュー
          // 保存済みだがマスターに無い名前＝マスターから消された後の記録。**選択状態を落とさない**ために末尾へ別枠で出す。
          var _skOrphans = (fSkipReasons || []).filter(function(x) { return x && x !== _EL_SKIP_MISS && _skRsns.indexOf(x) < 0; });   // 予約タグは固定チップで別に出すのでここには出さない
          var _addSkipR = function(nm) {
            nm = (nm || "").trim(); if (!nm) return;
            if (nm === _EL_SKIP_MISS) { alert("「" + _EL_SKIP_MISS + "」は自動で付く予約の理由なので、選択肢には追加できません。"); return; }
            save(function(prev) {
              var cur = (prev.custom && Array.isArray(prev.custom.skipReasons)) ? prev.custom.skipReasons : _DEF_SKIP_REASONS.slice();
              if (cur.indexOf(nm) >= 0) return prev;
              return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { skipReasons: cur.concat([nm]) }) });
            });
            // 追加したものはそのまま選択状態にする＝「追加→もう一度タップして選ぶ」の二度手間を無くす。
            setFSkipReasons(function(p) { return (p || []).indexOf(nm) >= 0 ? p : (p || []).concat([nm]); });
          };
          var _delSkipR = function(nm) {
            save(function(prev) {
              var cur = (prev.custom && Array.isArray(prev.custom.skipReasons)) ? prev.custom.skipReasons : _DEF_SKIP_REASONS.slice();
              return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { skipReasons: cur.filter(function(x) { return x !== nm; }) }) });
            });
            setFSkipReasons(function(p) { return (p || []).filter(function(x) { return x !== nm; }); });
          };
          // 改名: マスターの名前を変え、過去記録(全charts.signalsのskipReasons[])も一括追従。既存名への改名は「統合」(dedupe)。
          var _renameSkipR = function(oldNm, newNm) {
            newNm = (newNm || "").trim();
            if (!newNm || newNm === oldNm) return;
            if (newNm === _EL_SKIP_MISS) { alert("「" + _EL_SKIP_MISS + "」は自動で付く予約の理由なので、この名前には変更できません。"); return; }
            save(function(prev) {
              var cur = (prev.custom && Array.isArray(prev.custom.skipReasons)) ? prev.custom.skipReasons : _DEF_SKIP_REASONS.slice();
              var _rnM = cur.map(function(x) { return x === oldNm ? newNm : x; });
              var newMaster = _rnM.filter(function(x, i) { return x && _rnM.indexOf(x) === i; });
              var charts = prev.charts || {}, newCharts = {};
              Object.keys(charts).forEach(function(ck) {
                var c = charts[ck];
                if (!c || !Array.isArray(c.signals)) { newCharts[ck] = c; return; }
                var changed = false;
                var sigs = c.signals.map(function(s) {
                  if (!s || !Array.isArray(s.skipReasons) || s.skipReasons.indexOf(oldNm) < 0) return s;
                  var _rl = s.skipReasons.map(function(x) { return x === oldNm ? newNm : x; });
                  changed = true;
                  return Object.assign({}, s, { skipReasons: _rl.filter(function(x, i) { return x && _rl.indexOf(x) === i; }) });
                });
                newCharts[ck] = changed ? Object.assign({}, c, { signals: sigs }) : c;
              });
              return Object.assign({}, prev, {
                custom: Object.assign({}, prev.custom || {}, { skipReasons: newMaster }),
                charts: newCharts
              });
            });
            setFSkipReasons(function(p) {
              var _n = (p || []).map(function(x) { return x === oldNm ? newNm : x; });
              return _n.filter(function(x, i) { return x && _n.indexOf(x) === i; });
            });
          };
          var _skOptBtn = function(label, sel, onClick, dashed, title) {
            return React.createElement("button", { type: "button", onClick: onClick, title: title || null,
              style: { padding: "3px 9px", fontSize: 11, fontWeight: sel ? 800 : 600,
                border: sel ? "2px solid #1D4ED8" : (dashed ? "1px dashed #bbb" : "1px solid #ddd"),
                background: sel ? "#EFF6FF" : "#fff", color: sel ? "#1D4ED8" : "#666",
                borderRadius: 5, cursor: "pointer", lineHeight: 1.3 } }, label);
          };
          return React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, marginBottom: 8 } },
            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4 } },
              // 予約タグ「未達」2026-08-24c: 未達のときだけ、選択済み・クリック不可の固定チップとして先頭に出す。
              // 手で外せないのは「事実」だから＝高値を直してEP到達に変われば、このチップは自動で消える。
              (_fEpIdxLive < 0) ? React.createElement("span", { key: "__miss__",
                title: "α（EP）に到達しなかったという事実なので自動で付きます。手では外せません（高値を直してEP到達に変われば自動で消えます）",
                style: { display: "inline-flex", alignItems: "center", gap: 3, padding: IS_TOUCH ? "5px 9px" : "3px 8px", fontSize: 11, fontWeight: 800,
                  border: "2px solid #6D28D9", background: "#F5F3FF", color: "#6D28D9", borderRadius: 5, lineHeight: 1.3, cursor: "default" } },
                React.createElement("span", { style: { fontSize: 9 } }, "🔒"), _EL_SKIP_MISS) : null,
              _skRsns.map(function(rsn) {
                var on = (fSkipReasons || []).indexOf(rsn) >= 0;
                var _d0 = _skipRsnDragRef.current;
                var _dragging = !!(_d0 && _d0.started && _d0.name === rsn);
                return React.createElement("span", { key: rsn, "data-skiprsn": rsn,
                  // ⚠️data属性は応用αの根拠チップ(data-rsn)と**別名**にすること。同じ画面に両方出るので、同名だと掴んだチップが混線する。
                  onPointerDown: function(e) {
                    // setPointerCaptureはドラッグ開始まで呼ばない＝タップ時にclickがretargetされ内側buttonのonClickが発火しない不具合の回避（2026-07-06gと同じ）。
                    _skipRsnDragRef.current = { name: rsn, sx: e.clientX, sy: e.clientY, started: false, list: null };
                  },
                  onPointerMove: function(e) {
                    var d = _skipRsnDragRef.current;
                    if (!d || d.name !== rsn) return;
                    if (!d.started) {
                      if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 7) return;
                      d.started = true;
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_e0) {}
                      d.list = _skRsnM.slice();
                      _skipRsnMovedRef.current = true;
                      setFSkipRsnOrder({ list: d.list.slice() });
                      return;
                    }
                    var el = document.elementFromPoint(e.clientX, e.clientY);
                    var chip = (el && el.closest) ? el.closest("[data-skiprsn]") : null;
                    if (!chip) return;
                    var over = chip.getAttribute("data-skiprsn");
                    if (!over || over === d.name) return;
                    var lst = d.list.slice();
                    var fi = lst.indexOf(d.name), ti = lst.indexOf(over);
                    if (fi < 0 || ti < 0 || fi === ti) return;
                    lst.splice(fi, 1); lst.splice(ti, 0, d.name);
                    d.list = lst;
                    setFSkipRsnOrder({ list: lst.slice() });
                  },
                  onPointerUp: function() {
                    var d = _skipRsnDragRef.current;
                    _skipRsnDragRef.current = null;
                    if (d && d.started && d.list) {
                      var _fin = d.list.slice();
                      save(function(prev) { return Object.assign({}, prev, { custom: Object.assign({}, prev.custom || {}, { skipReasons: _fin }) }); });
                      setTimeout(function() { _skipRsnMovedRef.current = false; }, 0);
                    }
                    setFSkipRsnOrder(null);
                  },
                  onPointerCancel: function() { _skipRsnDragRef.current = null; _skipRsnMovedRef.current = false; setFSkipRsnOrder(null); },
                  style: { display: "inline-flex", alignItems: "center", gap: 1, touchAction: "none",
                    boxShadow: _dragging ? "0 2px 8px rgba(0,0,0,0.3)" : null,
                    transform: _dragging ? "scale(1.06)" : null,
                    opacity: _dragging ? 0.9 : null } },
                  _skOptBtn(rsn, on, function() {
                    if (_skipRsnMovedRef.current) { _skipRsnMovedRef.current = false; return; }   // ドラッグ直後のclickは選択に変換しない
                    setFSkipReasons(on ? (fSkipReasons || []).filter(function(x) { return x !== rsn; }) : (fSkipReasons || []).concat([rsn]));
                  }, false, null),
                  fSkipRsnMgr ? React.createElement(React.Fragment, null,
                    React.createElement("button", { type: "button", title: "この選択肢の名前を変更（過去の記録の理由名も一括変更）", onClick: function() { if (_skipRsnMovedRef.current) { _skipRsnMovedRef.current = false; return; } _skipRsnValRef.current = rsn; setFSkipRsnInput({ old: rsn, val: rsn }); }, style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #93C5FD", background: "#EFF6FF", color: "#1D4ED8", borderRadius: 4, cursor: "pointer" } }, "✎"),
                    React.createElement("button", { type: "button", title: "この選択肢を削除（過去の記録に付いた理由名はそのまま残ります）", onClick: function() { if (_skipRsnMovedRef.current) { _skipRsnMovedRef.current = false; return; } setFSkipRsnInput(null); _delSkipR(rsn); }, style: { padding: "1px 5px", fontSize: 11, fontWeight: 800, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", borderRadius: 4, cursor: "pointer" } }, "×")
                  ) : null);
              }),
              // マスターから消された名前が付いている記録＝選択済みのまま出す（点線枠）。タップで外せるが並べ替え・改名の対象にはしない。
              _skOrphans.map(function(rsn) {
                return _skOptBtn(rsn + "（一覧外）", true, function() {
                  setFSkipReasons((fSkipReasons || []).filter(function(x) { return x !== rsn; }));
                }, true, "選択肢の一覧には無い名前です（この記録に保存されています）。外すとこの記録から消えます");
              }),
              (function() {
                var _open = !!(fSkipRsnInput && fSkipRsnInput.old == null);
                return React.createElement("button", { type: "button", title: "見送り理由の選択肢を追加（その場で入力・追加したものはこの記録にも選択されます）", onClick: function() {
                  if (_open) { setFSkipRsnInput(null); return; }
                  _skipRsnValRef.current = "";
                  setFSkipRsnInput({ val: "" });
                }, style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, border: _open ? "1px solid #0369A1" : "1px solid #ddd", background: _open ? "#EFF6FF" : "#fff", color: "#0369A1", borderRadius: 5, cursor: "pointer" } }, _open ? "✕ 閉じる" : "＋ 追加");
              })(),
              React.createElement("button", { type: "button", title: "選択肢の名前変更・削除モード（✎で改名・×で削除）。並べ替えはチップを長押しドラッグ", onClick: function() { setFSkipRsnMgr(!fSkipRsnMgr); setFSkipRsnInput(null); }, style: { padding: "3px 8px", fontSize: 11, fontWeight: 700, border: "1px solid " + (fSkipRsnMgr ? "#B91C1C" : "#ddd"), background: fSkipRsnMgr ? "#FEF2F2" : "#fff", color: fSkipRsnMgr ? "#B91C1C" : "#888", borderRadius: 5, cursor: "pointer" } }, fSkipRsnMgr ? "完了" : "✎ 編集")
            ),
            fSkipRsnInput ? React.createElement("div", { style: { display: "flex", gap: 5, marginTop: 2, alignItems: "center", flexWrap: "wrap" } },
              fSkipRsnInput.old != null ? React.createElement("span", { style: { fontSize: 10, color: "#1D4ED8", fontWeight: 700, whiteSpace: "nowrap" } }, "『" + fSkipRsnInput.old + "』を改名:") : null,
              React.createElement(FastInput, {
                type: "text",
                value: fSkipRsnInput.val || "",
                onChange: function(v) { _skipRsnValRef.current = v; setFSkipRsnInput(function(p) { return p ? Object.assign({}, p, { val: v }) : p; }); },
                placeholder: fSkipRsnInput.old != null ? "新しい名前" : "新しい見送り理由の選択肢",
                style: { flex: 1, minWidth: 120, padding: "6px 9px", fontSize: 12, border: "1px solid #93C5FD", borderRadius: 6, background: "#fff", boxSizing: "border-box" }
              }),
              React.createElement("button", { type: "button", onClick: function() {
                _fiFlushAll();
                var _nm = (_skipRsnValRef.current || "").trim();
                if (!_nm) return;
                if (fSkipRsnInput.old != null) _renameSkipR(fSkipRsnInput.old, _nm); else _addSkipR(_nm);
                _skipRsnValRef.current = "";
                setFSkipRsnInput(null);
              }, style: { padding: "6px 14px", fontSize: 12, fontWeight: 700, background: "#0369A1", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap" } }, fSkipRsnInput.old != null ? "変更" : "追加"),
              React.createElement("button", { type: "button", onClick: function() { _skipRsnValRef.current = ""; setFSkipRsnInput(null); }, style: { padding: "6px 10px", fontSize: 12, fontWeight: 700, background: "#fff", color: "#888", border: "1px solid #ddd", borderRadius: 6, cursor: "pointer" } }, "✕")
            ) : null
          );
        })(),
        // ②詳細（文章）＝従来の skipMemo。必須は選択肢の側に移ったのでここは常に任意。
        React.createElement("div", { style: SH_ }, "理由詳細",   // 見出し「詳細」→「理由詳細」2026-11-04（ユーザー指示・要審議と揃える）
          React.createElement("span", { style: { color: "#6B7280", fontWeight: 700, marginLeft: 5, fontSize: 10 } }, "任意")),
        React.createElement(FastInput, {
          multiline: true,
          autoResize: true,
          value: fSkipMemo,
          onChange: function(v) { setFSkipMemo(v); },
          placeholder: "選択肢だけで足りないときに書く（記録帳の月間・週間タブで「見送りコスト」として集計されます）",
          rows: 2,
          style: Object.assign({}, I, { fontFamily: "inherit", resize: "none", overflow: "hidden", minHeight: 56, marginBottom: 8 })
        })
      ) : null,
      fThru ? React.createElement(React.Fragment, null,
        React.createElement("div", { style: { marginBottom: 8, fontSize: 11, fontWeight: 600, color: "#6B7280", background: "#F5F5F4", border: "1px solid #D6D3D1", borderRadius: 6, padding: "6px 9px" } },
          "スルー＝この記録は合計額・データ分析に算入されません（下の算入チェックに関わらず）。一覧では灰色表示になります。"),
        React.createElement("div", { style: SH_ }, "スルーの理由",
          !isEdit ? React.createElement("span", { style: { color: "#DC2626", fontWeight: 800, marginLeft: 5, fontSize: 10 } }, "必須") : null,
          React.createElement("span", { style: { color: "#6B7280", fontWeight: 600, marginLeft: 6, fontSize: 10 } }, "複数選択できます")),
        React.createElement(_SnReasonPicker, { data: data, save: save, masterKey: "thruReasons", defaults: _DEF_THRU_REASONS, sigKey: "thruReasons", noun: "スルー理由",
          value: fThruReasons, onChange: function(l) { setFThruReasons(l); } }),
        // 理由詳細（文章・任意）2026-11-04 ユーザー指示「スルーにも詳細テキスト欄」＝要審議・見送りの理由詳細と同じ部品。
        //   保存先は旧・根拠メモと同じ signal.thruMemo（2026-10-17に入力欄だけ廃止していたものを復活）＝過去記録の文章はそのまま欄に入って編集できる。
        React.createElement("div", { style: SH_ }, "理由詳細",
          React.createElement("span", { style: { color: "#6B7280", fontWeight: 700, marginLeft: 5, fontSize: 10 } }, "任意")),
        React.createElement(FastInput, {
          multiline: true,
          autoResize: true,
          value: fThruMemo,
          onChange: function(v) { setFThruMemo(v); },
          placeholder: "選択肢だけで足りないときに書く",
          rows: 2,
          style: Object.assign({}, I, { fontFamily: "inherit", resize: "none", overflow: "hidden", minHeight: 56, marginBottom: 8 })
        })
      ) : null,
      fReview ? React.createElement(React.Fragment, null,
        React.createElement("div", { style: { marginBottom: 8, fontSize: 11, fontWeight: 600, color: "#9D174D", background: "#FDF2F8", border: "1px solid #FBCFE8", borderRadius: 6, padding: "6px 9px" } },
          fThru ? "要審議（スルーと併用）＝スルーも選んでいるので、合計損益・データ分析には算入されません（スルー優先・一覧は灰色＋「審」）。"
            : (fEntered ? "要審議（ありと併用）＝実際に入った記録で、判断をあとで見直したい印。合計の扱いはエントリーと同じです。" : "要審議＝判断を保留する記録の印。合計の扱いは上の選択（見逃し／見送り＝仮想損益で算入）どおりです。")),
        React.createElement("div", { style: SH_ }, "要審議の理由",
          !isEdit ? React.createElement("span", { style: { color: "#DC2626", fontWeight: 800, marginLeft: 5, fontSize: 10 } }, "必須") : null,
          React.createElement("span", { style: { color: "#6B7280", fontWeight: 600, marginLeft: 6, fontSize: 10 } }, "複数選択できます")),
        React.createElement(_SnReasonPicker, { data: data, save: save, masterKey: "reviewReasons", defaults: _DEF_REVIEW_REASONS, sigKey: "reviewReasons", noun: "要審議の理由",
          value: fReviewReasons, onChange: function(l) { setFReviewReasons(l); } }),
        // 理由詳細（文章・任意）2026-11-04 ユーザー指示「要審議も見送りの理由と同様にテキスト欄を」＝見送りの理由詳細と同じ部品。
        //   保存先は旧・根拠メモと同じ signal.reviewMemo（2026-10-17に入力欄だけ廃止していたものを復活）＝過去記録の文章はそのまま欄に入って編集できる。
        React.createElement("div", { style: SH_ }, "理由詳細",
          React.createElement("span", { style: { color: "#6B7280", fontWeight: 700, marginLeft: 5, fontSize: 10 } }, "任意")),
        React.createElement(FastInput, {
          multiline: true,
          autoResize: true,
          value: fReviewMemo,
          onChange: function(v) { setFReviewMemo(v); },
          placeholder: "選択肢だけで足りないときに書く",
          rows: 2,
          style: Object.assign({}, I, { fontFamily: "inherit", resize: "none", overflow: "hidden", minHeight: 56, marginBottom: 8 })
        })
      ) : null,
      fEntered && React.createElement("div", { style: { marginBottom: 8, padding: "8px 10px", borderRadius: 6, background: "#FBF2D5", border: "1px solid #E5C76B" } },

        React.createElement("div", { style: { marginBottom: 8 } },
          React.createElement("div", { style: { fontSize: 12, color: "#666", fontWeight: 600, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 } },
            "実現損益",
            (fPriceIn && fPriceOut && parseFloat(fPriceIn) && parseFloat(fPriceOut)) && React.createElement("span", {
              style: { fontSize: 10, padding: "1px 6px", borderRadius: 4, background: "#EEF2FF", color: "#4338CA", border: "1px solid #C7D2FE", fontWeight: 600 }
            }, "⚡ 自動計算")
          ),
          
          React.createElement("div", { style: { marginBottom: 6, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" } },
            React.createElement("label", { style: { fontSize: 11, color: "#666" } }, "株数",
              React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, marginTop: 2 } },
                React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 6, overflow: "hidden" } },
                  React.createElement("input", {
                    type: "text", inputMode: "numeric", min: "0", step: "100",
                    value: fShares,
                    onChange: function(e) { setFShares(_toHankakuNum(e.target.value)); },
                    onKeyDown: function(e) {
                      if (e.key === "ArrowUp")   { e.preventDefault(); setFShares(function(v) { return String((parseInt(v) || 0) + 100); }); }
                      if (e.key === "ArrowDown") { e.preventDefault(); setFShares(function(v) { return String(Math.max(0, (parseInt(v) || 0) - 100)); }); }
                    },
                    placeholder: "100",
                    style: { padding: "9px 10px", border: "none", outline: "none", background: "#fff", width: 120, textAlign: "right", fontSize: 13, boxSizing: "border-box" }
                  }),
                  _stepBtn(
                    function() { setFShares(function(v) { return String((parseInt(v)||0) + 100); }); },
                    function() { setFShares(function(v) { return String(Math.max(0, (parseInt(v)||0) - 100)); }); }
                  )
                ),
                React.createElement("span", { style: { fontSize: 12, color: "#666" } }, "株")
              )
            ),
            React.createElement("label", { style: { fontSize: 11, color: "#0369A1", fontWeight: 700 } }, "α値（取引時の採用値）",
              React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, marginTop: 2 } },
                React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #BAE6FD", borderRadius: 6, overflow: "hidden" } },
                  React.createElement("input", {
                    type: "text", inputMode: "numeric", min: "0", max: "50", step: "1",
                    value: fTradeAlpha,
                    onChange: function(e) { var v = _toHankakuNum(e.target.value); if (v === "") { setFTradeAlpha(""); return; } var n = Number(v); if (isNaN(n)) return; if (n > 50) n = 50; if (n < 0) n = 0; setFTradeAlpha(String(n)); },
                    placeholder: "—",
                    style: { padding: "9px 10px", border: "none", outline: "none", background: "#fff", width: 70, textAlign: "right", fontSize: 13, boxSizing: "border-box" }
                  }),
                  _stepBtn(
                    function() { setFTradeAlpha(function(v) { return String(Math.min(50, (Number(v)||0) + 1)); }); },
                    function() { setFTradeAlpha(function(v) { return String(Math.max(0, (Number(v)||0) - 1)); }); }
                  )
                ),
                React.createElement("span", { style: { fontSize: 12, color: "#666" } }, "円")
              )
            ),
            // 2026-08-05 E-OSを「入(Entry足)／出(Exit足)」の2段に。どちらもOS1〜5から選ぶ（OS4=H1・OS5=H2）。
            // 出は入より前を選べない（入が未選択なら全部選べる）。入を後ろへ動かして出が前になったら出を外す。
            // labelでなくdivにしているのは、labelの中のbuttonがクリックを二重に拾うのを避けるため。
            React.createElement("div", { style: { fontSize: 11, color: "#9A3412", fontWeight: 700 } }, "E-OS",
              [["入", fEntryOsNo, setFEntryOsNo, "#C0392B", "#FCEBEB"],
               ["出", fExitOsNo, setFExitOsNo, "#1D4ED8", "#EFF6FF"]].map(function(_r) {
                var _lb = _r[0], _cur = _r[1], _set = _r[2], _c = _r[3], _bg = _r[4];
                var _isExit = (_lb === "出");
                return React.createElement("div", { key: _lb, style: { display: "flex", alignItems: "center", gap: 3, marginTop: 2 } },
                  React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#9A3412", width: 14, flexShrink: 0 } }, _lb),
                  [1, 2, 3, 4, 5].map(function(_no) {
                    var on = (_cur === _no);
                    var dis = _isExit && fEntryOsNo != null && _no < fEntryOsNo;
                    return React.createElement("button", { key: _no, type: "button", disabled: dis,
                      title: "OS" + _no + (_no === 4 ? "（H1）" : _no === 5 ? "（H2）" : "") + (_isExit ? " で手じまい" : " でエントリー"),
                      onClick: function() {
                        if (dis) return;
                        _set(on ? null : _no);
                        if (!_isExit && !on && fExitOsNo != null && fExitOsNo < _no) setFExitOsNo(null);
                      },
                      style: { padding: "6px 9px", fontSize: 12, fontWeight: 700, borderRadius: 6, cursor: dis ? "not-allowed" : "pointer",
                        border: "1.5px solid " + (on ? _c : "#ddd"), background: on ? _bg : "#fff",
                        color: on ? _c : (dis ? "#ddd" : "#999"), opacity: dis ? 0.5 : 1 } }, _no);
                  }));
              })
            )
          ),
          // 2026-08-04 価格（入り）・価格（出）は横並びにして幅を詰めた（各132px）。
          // Entry-OS値/Exit-OS値は手入力をやめ、その隣に「価格−水準線」の自動表示にした（計算は上のuseEffect・保存は従来どおりentryOsVal/exitOsVal）。
          React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: 14, marginBottom: 4, flexWrap: "wrap" } },
            [["価格（入り）", fPriceIn, setFPriceIn, "Entry-OS", fEntryOsSign, fEntryOsVal],
             ["価格（出）", fPriceOut, setFPriceOut, "Exit-OS", fExitOsSign, fExitOsVal]].map(function(_g) {
              var _lb = _g[0], _pv = _g[1], _setP = _g[2], _oLb = _g[3], _oSign = _g[4], _oVal = _g[5];
              var _col = _oSign === "+" ? "#C0392B" : _oSign === "-" ? "#1E8449" : "#999";
              var _bg = _oSign === "+" ? "#FCEBEB" : _oSign === "-" ? "#EAF3DE" : "#f5f4f0";
              var _has = _oVal !== "" && _oVal != null && !isNaN(Number(_oVal));
              return React.createElement("div", { key: _lb, style: { display: "flex", alignItems: "flex-end", gap: 6 } },
                React.createElement("label", { style: { fontSize: 11, color: "#666", display: "flex", flexDirection: "column" } }, _lb,
                  React.createElement("div", { style: { display: "flex", alignItems: "stretch", border: "1px solid #ccc", borderRadius: 6, overflow: "hidden", marginTop: 2, width: 132 } },
                    React.createElement("input", {
                      type: "text", inputMode: "decimal", step: "any",
                      value: _pv, onChange: function(e) { _setP(_toHankakuDecimal(e.target.value)); },
                      placeholder: "0",
                      style: { padding: "9px 8px", border: "none", outline: "none", background: "#fff", flex: 1, minWidth: 0, textAlign: "right", fontSize: 13, boxSizing: "border-box" }
                    }),
                    _stepBtn(
                      function() { _setP(function(v) { return String((parseFloat(v)||0) + 1); }); },
                      function() { _setP(function(v) { return String(Math.max(0, (parseFloat(v)||0) - 1)); }); }
                    )
                  )
                ),
                React.createElement("div", { style: { display: "flex", flexDirection: "column" } },
                  React.createElement("span", { style: { fontSize: 11, color: "#666", marginBottom: 2, display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" } }, _oLb,
                    React.createElement("span", { title: "価格 − 基準ラインで自動計算（基準ライン比）", style: { fontSize: 9, fontWeight: 700, color: "#B45309", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 4, padding: "0 4px" } }, "⚡自動")),
                  React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 3 } },
                    React.createElement("span", {
                      style: { display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: 3, width: 84, padding: "9px 8px",
                        borderRadius: 6, border: "1px solid #e5e0d6", background: _bg, color: _col, fontSize: 13, fontWeight: 700,
                        boxSizing: "border-box", fontVariantNumeric: "tabular-nums" }
                    },
                      _has ? React.createElement("span", { style: { fontSize: 12 } }, _oSign === "+" ? "↑" : _oSign === "-" ? "↓" : "↕") : null,
                      _has ? _oVal : React.createElement("span", { style: { color: "#bbb", fontWeight: 400 } }, "—")),
                    React.createElement("span", { style: { fontSize: 11, color: "#888" } }, "円"))
                )
              );
            })
          ),
          React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } },
            React.createElement("span", {
              style: {
                display: "inline-block", padding: "8px 16px", fontSize: 16, fontWeight: 800,
                color: fRealSign === "+" ? "#C0392B" : fRealSign === "-" ? "#1E8449" : "#555",
                background: fRealSign === "+" ? "#FCEBEB" : fRealSign === "-" ? "#EAF3DE" : "#f5f5f5",
                borderRadius: 6, border: "1px solid " + (fRealSign === "+" ? "#F5B7B1" : fRealSign === "-" ? "#A9DFBF" : "#ddd"),
                minWidth: 120, textAlign: "right"
              }
            }, (fReal === "" || fReal == null) ? "—" : (fReal === "0" ? "0円" : (fRealSign === "-" ? "−" : "+") + Number(fReal).toLocaleString() + "円")),
            React.createElement("span", { style: { fontSize: 11, color: "#0369A1", whiteSpace: "nowrap" } },
              "⚡ 価格×株数で自動計算（" + (fTradeType === "空売" ? "入値−出値" : "出値−入値") + "）")
          )
        )
      ),
      
      React.createElement("div", { style: SH_ }, "\u53CD\u7701\u30FB\u30E1\u30E2"),
      React.createElement(FastInput, {
        multiline: true,
        autoResize: true,
        value: fReflection,
        onChange: function(v) { setFReflection(v); },
        placeholder: "",
        rows: 2,
        style: Object.assign({}, I, { fontFamily: "inherit", resize: "none", overflow: "hidden", minHeight: 56 })
      }),


      React.createElement("div", { style: { marginTop: 16 } },
        _fIsProv ? React.createElement("div", { style: { fontSize: 10.5, fontWeight: 700, color: "#15803D", background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 5, padding: "4px 8px", marginBottom: 6, lineHeight: 1.45 } },
          "仮シグナルを選択中です。合計損益には算入せず、件数・到達・勝率と分析には残します（下の切替は固定）。") : null,
        React.createElement("div", { style: { fontSize: 10.5, color: "#94A3B8", fontWeight: 700, marginBottom: 6, lineHeight: 1.4 } }, "合計算入＝損益の合計に／データ算入＝分析（α値・OS値・推奨α・勝率等）に、それぞれ算入するか。※候補銘柄（日替わり）でその日「本日の取引銘柄」でない記録は、合計算入ONのままでも自動でグランド合計から外れます（分析には残る）。"),
        React.createElement("div", { style: { display: "flex", gap: 8 } },
          // 仮シグナル選択中は算入が強制される（合計=×／データ=○）ので、実値ではなく強制後の値を出し、押しても動かないことを見た目で示す 2026-09-22。
          [["calc", _fIsProv ? false : fIncl, setFIncl, "合計算入", "合計損益に算入"], ["data", _fIsProv ? true : fInclData, setFInclData, "データ算入", "分析に算入"]].map(function(_c2) {
            var _cOn = _c2[1];
            return React.createElement("div", { key: _c2[0],
              onClick: _fIsProv ? null : (function(_setF) { return function() { _setF(function(v) { return !v; }); }; })(_c2[2]),
              title: _fIsProv ? "仮シグナルを選んでいる間は固定されます（合計には算入せず、分析には残す）" : null,
              style: { flex: 1, display: "flex", alignItems: "center", gap: 8, padding: "11px 13px", borderRadius: 8, cursor: "pointer", userSelect: "none",
                border: "1px solid " + (_cOn ? "#A9DFBF" : "#e0e0e0"), background: _cOn ? "#EAF3DE" : "#f5f5f5" } },
              React.createElement("span", { style: { width: 22, height: 22, borderRadius: 5, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 15, fontWeight: 900, color: "#fff", border: "2px solid " + (_cOn ? "#1E8449" : "#bbb"), background: _cOn ? "#1E8449" : "#fff" } }, _cOn ? "✓" : ""),
              React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 1 } },
                React.createElement("span", { style: { fontSize: 13, fontWeight: 800, color: "#1a1a1a" } }, _c2[3]),
                React.createElement("span", { style: { fontSize: 10.5, color: _cOn ? "#1E8449" : "#999", fontWeight: 600 } }, _cOn ? _c2[4] : "除外")));
          }))),

      React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 16 } },
        React.createElement("button", {
          onClick: onClose,
          style: { flex: 1, padding: "12px", fontSize: 13, fontWeight: 600, background: "#f5f4f0", border: "1px solid #ddd", borderRadius: 6, cursor: "pointer", color: "#555" }
        }, "キャンセル"),
        React.createElement("button", {
          onMouseDown: _fiFlushAll,
          onTouchStart: _fiFlushAll,
          onClick: handleSave,
          style: { flex: 2, padding: "12px", fontSize: 13, fontWeight: 700, background: "#1a1a1a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }
        }, isEdit ? "\u66F4\u65B0" : "\u4FDD\u5B58"),
        isEdit && React.createElement("button", {
          onClick: function() {
            window._snConfirm("このエントリー記録を削除しますか？").then(function(_ok){ if(!_ok) return;
            _elDeleteSignal(save, initial.stock, initial.date, initSig.id);
            onClose();
            });
          },
          style: { padding: "12px 16px", fontSize: 13, fontWeight: 600, background: "#FCEBEB", color: "#C0392B", border: "1px solid #F5C6CB", borderRadius: 6, cursor: "pointer" }
        }, "削除")
      )
    )
  );
}




// 記録カードのチャート 2026-11-09（ユーザー決定：案A＝左にチャート・右に損益）。CA の足データを、カードが画面に見えたときだけ読み込む（同じ銘柄・日は _snlCache で1回）。
//   既定の分足＝記録の分足（1分のみ→1分・5分のみ→5分・両方/未設定→1分）、切り替え可。重ねるもの＝水準線・EP・損切・実現到達・起点の足・シグナルの足・決済（H1/H2/損切）。
function _elCardChartMarks(s, alpha, cutLine) {
  var lv = (s && s.levelPrice != null && s.levelPrice !== "" && !isNaN(Number(s.levelPrice))) ? Number(s.levelPrice) : null;
  var a = (alpha != null && !isNaN(Number(alpha))) ? Number(alpha) : null;
  var ep = (lv != null && a != null) ? Math.round((lv + a) * 100) / 100 : null;
  var stop = (ep != null && cutLine != null && !isNaN(Number(cutLine))) ? Math.round((ep + Number(cutLine)) * 100) / 100 : null;
  var rv = _elRideVals(s, alpha, cutLine);
  var reach = (lv != null && rv && rv.mx != null) ? Math.round((lv + Number(rv.mx)) * 100) / 100 : null;
  var hl = [];   // 損切・到達の横線は不要・EPは起点と同じ〇（ユーザー指示 2026-11-09）
  var _r = (ep != null && _epIsV2(s) && a != null) ? _epResolve(s, a) : null;
  var epMk = (_r && _r.epIdx >= 0 && _r.judge === "ok") ? { off: _r.epIdx, p: ep, ring: true, color: "#fb923c" } : null;
  var exit = (rv && lv != null && rv.exitC != null) ? { off: rv.exitIdx, p: Math.round((lv + Number(rv.exitC)) * 100) / 100, label: rv.stopped ? "損切" : (rv.lbl === "EP" ? "決済" : "決済" + rv.lbl), color: rv.stopped ? "#f87171" : "#4ade80" } : null;
  return { hl: hl, exit: exit, ep: epMk };
}
function _ElCardChart(_p) {
  var rec = _p.record, s = rec.signal || {};
  var wrap = useRef(null);
  var _vs = useState(false), vis = _vs[0], setVis = _vs[1];
  var _cs = useState(null), ca = _cs[0], setCa = _cs[1];
  var _ws = useState(0), cw = _ws[0], setCw = _ws[1];
  var mb = _minBarList(s);
  var _ts = useState(mb.length === 1 && mb[0] === 5 ? "5" : "1"), tf = _ts[0], setTf = _ts[1];
  useEffect(function() {
    var el = wrap.current; if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setVis(true); return; }
    var io = new IntersectionObserver(function(es) { if (es.some(function(e) { return e.isIntersecting; })) { setVis(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el); return function() { io.disconnect(); };
  }, []);
  useEffect(function() {
    var el = wrap.current; if (!el) return;
    var upd = function() { setCw(Math.floor(el.getBoundingClientRect().width)); }; upd();
    if (typeof ResizeObserver === "undefined") return;
    var ro = new ResizeObserver(upd); ro.observe(el); return function() { ro.disconnect(); };
  }, []);
  useEffect(function() {
    if (!vis) return; var alive = true;
    _snlLoad(rec.stock, rec.date, (_p.data && _p.data.custom) || {}).then(function(x) { if (alive) setCa(x); });
    return function() { alive = false; };
  }, [vis, rec.stock, rec.date]);
  var _btn = function(v, lbl) { var on = tf === v; return React.createElement("button", { type: "button", onClick: function(e) { e.stopPropagation(); setTf(v); }, style: { padding: "2px 10px", fontSize: 11, fontWeight: 700, border: "none", cursor: "pointer", background: on ? "#B45309" : "#fff", color: on ? "#fff" : "#B45309" } }, lbl); };
  var _msg = function(t) { return React.createElement("div", { style: { fontSize: 11, color: "#9CA3AF", background: "#F9FAFB", border: "1px dashed #E5E7EB", borderRadius: 6, padding: "18px 10px", textAlign: "center" } }, t); };
  var body;
  if (!vis || !ca) body = _msg("チャートを読み込み中…");
  else if (ca.st !== "ok") body = _msg("チャートなし（" + (ca.msg || "読み込めませんでした") + "）");
  else {
    var bars = _snlBars(ca, tf), si = _snlIdxAt(bars, s.time, tf);
    if (si < 0) body = _msg("チャートなし（この時刻の" + tf + "分足がありません）");
    else {
      var mk = _elCardChartMarks(s, _p.alpha, _p.cutLine), marks = [];
      if (mk.ep) { var t1 = _snlTm(s.time), pi = t1 == null ? -1 : _snlIdxAt(bars, _snlHm(t1 + mk.ep.off), tf); if (pi >= 0) marks.push({ i: pi, p: mk.ep.p, ring: true, color: mk.ep.color }); }
      if (mk.exit && mk.exit.off != null) { var t0 = _snlTm(s.time), ei = t0 == null ? -1 : _snlIdxAt(bars, _snlHm(t0 + mk.exit.off), tf); if (ei >= 0) marks.push({ i: ei, p: mk.exit.p, label: mk.exit.label, color: mk.exit.color }); }
      var kT = null, kP = null, tags = (s.tags && s.tags.length) ? s.tags : (s.tag ? [s.tag] : []);
      tags.some(function(t) { var ka = s.sigDetail && s.sigDetail[t] && s.sigDetail[t].kAt && s.sigDetail[t].kAt[tf]; if (ka && ka.t) { kT = ka.t; kP = (ka.p !== "" && ka.p != null && !isNaN(Number(ka.p))) ? Number(ka.p) : null; return true; } return false; });
      body = React.createElement(_SnLineChart, { bars: bars, sigIdx: si, w: Math.max(260, cw || 420), h: 280, tf: tf, level: s.levelPrice, kitenT: kT, kitenP: kP, hl: mk.hl, mk: marks });
    }
  }
  return React.createElement("div", { ref: wrap, onClick: function(e) { e.stopPropagation(); }, style: { display: "flex", flexDirection: "column", gap: 4, cursor: "default", minWidth: 0 } },
    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
      React.createElement("span", { style: { fontSize: 10, color: "#B08968", fontWeight: 700 } }, "チャート"),
      React.createElement("span", { style: { display: "inline-flex", border: "1px solid #FDBA74", borderRadius: 5, overflow: "hidden" } }, _btn("1", "1分足"), _btn("5", "5分足")),
      React.createElement("span", { style: { fontSize: 9.5, color: "#9CA3AF" } }, "ホイール／ピンチで拡大・ドラッグで左右")),
    body);
}
function EntryLogCard(_ref_elc) {
  var record = _ref_elc.record,
    onEdit = _ref_elc.onEdit,
    onGoDate = _ref_elc.onGoDate;
  var s = record.signal;
  var item = record.item;
  var entered = _elIsEntered(s, item);
  var realPnl = (item && item.pnl != null) ? Number(item.pnl)
    : (s.realizedPnl != null ? _elSignedVal(s.realizedPnl, s.realizedPnlSign) : null);
  var _elcAi = (_ref_elc.alpha != null)
    ? { alpha: Number(_ref_elc.alpha), cutLine: (_ref_elc.cutLine != null ? Number(_ref_elc.cutLine) : 15) }
    : (_ref_elc.data ? _elAlphaInfo(record, _ref_elc.data) : null);
  // 2026-07-16 カード刷新（案B 右パネル型）: 旧v1形式チップ(OS値/確定値/結果/EP損益/H1/H2)を廃し、表の最新式と同じ
  // 想定損益(_elHold2AmtNode)＋OS・損益詳細(_elDetailFlowStack)を右パネルに集約。旧planPnl/holdPnl/_dispResult/_dispHPは不要化。
  var _alpElc = _elcAi ? _elcAi.alpha : null;
  var _cutElc = (_elcAi && _elcAi.cutLine != null) ? _elcAi.cutLine : 15;

  var _chip = function(label, value, valueColor, extra) {
    return React.createElement("div", { style: Object.assign({ display: "inline-flex", flexDirection: "column", alignItems: "center", padding: "2px 6px", background: "#f5f4f0", borderRadius: 4, border: "1px solid #e8e5de", minWidth: 36 }, extra || {}) },
      React.createElement("span", { style: { fontSize: 8, color: "#aaa", fontWeight: 700, lineHeight: 1.2, whiteSpace: "nowrap" } }, label),
      React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: valueColor || "#333", lineHeight: 1.3, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" } }, value)
    );
  };
  var _gradeBadge = function(grade) {
    if (!grade || grade === "Z") return null;
    var gs = _GRADE_STYLE[grade] || _GRADE_STYLE.Z;
    return React.createElement("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 14, height: 14, borderRadius: "50%", background: gs.bg, color: gs.color, border: "1px solid " + gs.border, fontWeight: 800, fontSize: 8, marginRight: 2, flexShrink: 0 } }, grade);
  };

  return React.createElement("div", {
    style: { background: "#fff", border: "1px solid #e0ddd6", borderRadius: 8, padding: "8px 10px", marginBottom: 6, cursor: "pointer" },
    onClick: function() { if (onEdit) onEdit(record); },
    onMouseEnter: function(e) { e.currentTarget.style.borderColor = "#F97316"; },
    onMouseLeave: function(e) { e.currentTarget.style.borderColor = "#e0ddd6"; }
  },
    
    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 } },
      React.createElement("span", { style: { fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" } }, _fmtDow(record.date)),
      (_elIsExcluded(s) && !_elIsThru(s)) ? _elNotInclBadge(null, s) : (_elIsThru(s) ? _elSelOutBadge(s) : null),   // スルーは下の実エントリー状態チップで表示＝二重バッジ回避 2026-07-06
      s.time && React.createElement("span", { style: { fontSize: 12, color: "#666", fontWeight: 600 } }, s.time, _minBarBadge(s)),
      React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#9A3412" } }, _stkLbl(record.stock))
    ),
    _ref_elc.data ? _elCollPairNode(_ref_elc.data, record, _ref_elc.collScope) : null,

    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 } },
      s.tradeType && React.createElement("span", { style: { padding: "1px 5px", fontSize: 10, fontWeight: 700, background: s.tradeType === "空売" ? "#FCEBEB" : "#EAF3DE", color: s.tradeType === "空売" ? "#C0392B" : "#1E8449", borderRadius: 4, border: "1px solid " + (s.tradeType === "空売" ? "#F5C6CB" : "#A9DFBF") } }, s.tradeType),
      React.createElement("span", { style: { padding: "1px 5px", fontSize: 10, fontWeight: 600, background: entered ? "#E8F5E9" : (_elIsThru(s) ? "#E5E7EB" : (_elIsReview(s) ? "#FCE7F3" : "#f5f4f0")), color: entered ? "#2E7D32" : (_elIsThru(s) ? "#4B5563" : (_elIsReview(s) ? "#9D174D" : "#888")), borderRadius: 4, border: "1px solid " + (entered ? "#A9DFBF" : (_elIsThru(s) ? "#9CA3AF" : (_elIsReview(s) ? "#F9A8D4" : "#ddd"))) } }, entered ? "実エントリー" : (_elIsThru(s) ? (_elIsReview(s) ? "スルー＋要審議" : "スルー") : (_elIsReview(s) ? "要審議" : "見送り"))),
      (s.tags && s.tags.length > 0 ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : [])).map(function(t) {
        return React.createElement("span", { key: t, style: { padding: "1px 7px", fontSize: 11, fontWeight: 600, background: "#FFEDD5", color: "#9A3412", borderRadius: 5, border: "1px solid #FB923C" } }, t);   // 詳細は下の詳細タグ行に一本化（旧_elTagDispの括弧併記は二重表示だった）2026-07-16
      }),
      s.isCustomTag && React.createElement("span", { style: { padding: "1px 7px", fontSize: 11, fontWeight: 600, background: "#EEF2FF", color: "#4338CA", borderRadius: 5, border: "1px solid #C7D2FE" } }, s.customTagText || "(その他)"),
      s.tpDifficulty && React.createElement("span", { style: { padding: "1px 5px", fontSize: 10, fontWeight: 600, background: "#DCFCE7", color: "#14532D", borderRadius: 4, border: "1px solid #86EFAC" } }, "利確" + s.tpDifficulty),
      record.stockTags && record.stockTags.map(function(t) {
        return React.createElement("span", { key: t, style: { padding: "1px 5px", fontSize: 10, fontWeight: 600, background: "#EFF6FF", color: "#1D4ED8", borderRadius: 4, border: "1px solid #BFDBFE" } }, "📌 " + t);
      }),
      _elcAi && _elcAi.alpha != null && React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#0369A1", whiteSpace: "nowrap", padding: "1px 6px", background: "#F0F9FF", borderRadius: 4, border: "1px solid #BAE6FD" } }, "採用α " + _elAlphaShown(s, _elcAi.alpha) + "円"),
      _elcAi && _elcAi.alpha != null ? _elAlphaBreakdownNode(s, _elcAi.alpha) : null,
      _elcAi && _elcAi.alpha != null ? React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 3, whiteSpace: "nowrap" } },
        React.createElement("span", { style: { fontSize: 9, color: "#aaa", fontWeight: 700 } }, "E"),
        _epECell(s, _elcAi.alpha, _elcAi.cutLine)) : null
    ),

    React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" } },

      React.createElement("div", { style: { flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 } },
        React.createElement(_ElCardChart, { record: record, data: _ref_elc.data, alpha: _alpElc, cutLine: _cutElc }),
        (function() {   // 詳細タグ（底/起/特徴）＝明細表のシグナル欄2行表示(_elSigCell)とカードを対称に 2026-07-07
      var _dTags = (s.tags && s.tags.length > 0 ? s.tags : (s.tag && s.tag !== "__custom__" ? [s.tag] : []));
      var _parts = [];
      _dTags.forEach(function(t) {
        var _tfo = _elSigDetailTf(s, t);   // 分足ごと 2026-10-29h
        var _b = [];
        var _j;
        // ①が分足ごとに入っている記録＝①が起点のシグナル（寄り足ライン）: ①を「起」と表示し、k（その他・廃止）は出さない 2026-10-29k
        var _bOnTf = (_tfo["1"].b.length || _tfo["5"].b.length) && s.sigDetail && s.sigDetail[t] && s.sigDetail[t].tf;
        if ((_j = _elBJoin(s, t))) _b.push((_bOnTf ? "起 " : "底 ") + _j);
        if (!_bOnTf && (_j = _elTfJoin(_tfo, "k"))) _b.push("起 " + _j);
        if ((_j = _elTfJoin(_tfo, "p", "→"))) _b.push("通 " + _j);
        if (_b.length) _parts.push((_dTags.length > 1 ? t + ": " : "") + _b.join("・"));
      });
      if (!_parts.length) return null;
      return React.createElement("div", { style: { fontSize: 9.5, color: "#64748B", margin: "2px 0 2px", lineHeight: 1.4 } }, _parts.join(" ／ "));
    })(),
        !_epIsV2(s) && (s.osVal != null || s.osConfSign || (s.osConfVal != null && Number(s.osConfVal) === 0)) ? React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } },   // 旧v1記録のみ: OS連鎖が無いのでOS値/確定値チップを残す
          s.osVal != null ? _chip("OS値", s.osVal + "円", _vcol(s.osVal, true)) : null,
          (s.osConfSign || (s.osConfVal != null && Number(s.osConfVal) === 0)) ? _chip("確定値",
            Number(s.osConfVal) === 0 ? "0円" : (s.osConfSign === "+" ? "↑" : s.osConfSign === "-" ? "↓" : "↕") + Math.abs(Number(s.osConfVal)) + "円",
            Number(s.osConfVal) === 0 ? "#888" : _vcol(s.osConfVal, s.osConfSign === "+")) : null) : null,
        (s.holdMemo || s.hold2Memo) ? React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 2 } },
          s.holdMemo ? React.createElement("div", { style: { fontSize: 10, color: "#777", lineHeight: 1.4, whiteSpace: "pre-wrap" } }, React.createElement("span", { style: { color: "#aaa", fontWeight: 700, marginRight: 3 } }, "H１メモ"), s.holdMemo) : null,
          s.hold2Memo ? React.createElement("div", { style: { fontSize: 10, color: "#777", lineHeight: 1.4, whiteSpace: "pre-wrap" } }, React.createElement("span", { style: { color: "#aaa", fontWeight: 700, marginRight: 3 } }, "H２メモ"), s.hold2Memo) : null) : null,
        (s.alphaMemo && !_vapWorld(record.date)) ? React.createElement("div", { style: { fontSize: 11, color: "#555", lineHeight: 1.5, whiteSpace: "pre-wrap" } }, React.createElement("span", { style: { color: "#aaa", fontWeight: 700, marginRight: 3 } }, "αメモ"), s.alphaMemo) : null,
        // スルーの理由（選択肢）2026-10-17
        (s.passThrough === true && Array.isArray(s.thruReasons) && s.thruReasons.length) ? React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4, paddingLeft: 6, borderLeft: "2px solid #9CA3AF" } },
          React.createElement("span", { style: { fontSize: 11, color: "#9CA3AF", fontWeight: 700, marginRight: 1 } }, "スルー理由"),
          s.thruReasons.map(function(t) { return React.createElement("span", { key: t, style: { fontSize: 10, fontWeight: 700, color: "#4B5563", background: "#F3F4F6", border: "1px solid #D1D5DB", borderRadius: 4, padding: "0 6px", lineHeight: 1.6 } }, t); })) : null,
        s.thruMemo ? React.createElement("div", { style: { fontSize: 11, color: "#6B7280", lineHeight: 1.5, whiteSpace: "pre-wrap", paddingLeft: 6, borderLeft: "2px solid #9CA3AF" } }, React.createElement("span", { style: { color: "#9CA3AF", fontWeight: 700, marginRight: 3 } }, "スルー 理由詳細"), s.thruMemo) : null,
        // 要審議の理由（選択肢）2026-10-17
        (s.review === true && Array.isArray(s.reviewReasons) && s.reviewReasons.length) ? React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4, paddingLeft: 6, borderLeft: "2px solid #F9A8D4" } },
          React.createElement("span", { style: { fontSize: 11, color: "#DB2777", fontWeight: 700, marginRight: 1 } }, "審議理由"),
          s.reviewReasons.map(function(t) { return React.createElement("span", { key: t, style: { fontSize: 10, fontWeight: 700, color: "#9D174D", background: "#FDF2F8", border: "1px solid #FBCFE8", borderRadius: 4, padding: "0 6px", lineHeight: 1.6 } }, t); })) : null,
        // 確定待ちの理由 2026-10-19
        (s.ceOn === true && Array.isArray(s.ceReasons) && s.ceReasons.length) ? React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4, paddingLeft: 6, borderLeft: "2px solid #67E8F9" } },
          React.createElement("span", { style: { fontSize: 11, color: "#0E7490", fontWeight: 700, marginRight: 1 } }, "確定待ち理由" + (s.ceReasonTf ? "" : (s.ceTf === "1" || s.ceTf === "5") ? "（" + s.ceTf + "分足）" : s.ceTf === "1,5" ? "（1・5分足）" : "")),
          s.ceReasons.map(function(t) { var _rt = (s.ceReasonTf && s.ceReasonTf[t]) ? String(s.ceReasonTf[t]).replace(",", "・") + "分" : null; return React.createElement("span", { key: t, style: { fontSize: 10, fontWeight: 700, color: "#155E75", background: "#ECFEFF", border: "1px solid #A5F3FC", borderRadius: 4, padding: "0 6px", lineHeight: 1.6 } }, t + (_rt ? "（" + _rt + "）" : "")); })) : null,
        s.reviewMemo ? React.createElement("div", { style: { fontSize: 11, color: "#9D174D", lineHeight: 1.5, whiteSpace: "pre-wrap", paddingLeft: 6, borderLeft: "2px solid #F9A8D4" } }, React.createElement("span", { style: { color: "#DB2777", fontWeight: 700, marginRight: 3 } }, "要審議 理由詳細"), s.reviewMemo) : null,
        // 見送りの理由 2026-08-12。理由が無い見送り記録＝2026-08-12より前に付けた記録なので、赤字の「理由未記入」で拾えるようにする
        // （新規では必須にしたが既存は素通しなので、後からまとめて埋めるための目印）。
        // ⚠️「未記入」を出すのは**EPに到達している記録だけ** 2026-08-12d。未達はフォーム側でも必須から外した（入りようが無かった＝書く意味がない）ので、
        //   ここで赤字を出すと「埋めなければいけない記録」の目印として使えなくなる（未達は毎日出るので赤だらけになる）。理由が書いてあれば未達でも表示する。
        // 2026-08-18 2段構成化: ①選択肢(skipReasons[])をバッジで、②詳細(skipMemo)を従来どおり本文で出す。
        //   「未記入」の判定は _snSkipHasReason（選択肢と詳細のどちらかがあれば理由あり）＝選択肢だけの記録を赤字にしない。
        _snIsSkipRec(s, item) ? (_snSkipHasReason(s)
          ? React.createElement("div", { style: { paddingLeft: 6, borderLeft: "2px solid #93C5FD", display: "flex", flexDirection: "column", gap: 2 } },
              (Array.isArray(s.skipReasons) && s.skipReasons.filter(Boolean).length) ? React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3 } },
                React.createElement("span", { style: { fontSize: 11, color: "#2563EB", fontWeight: 700, marginRight: 1 } }, "見送り理由"),
                s.skipReasons.filter(Boolean).map(function(_r) {
                  return React.createElement("span", { key: _r, style: { fontSize: 10, fontWeight: 700, color: "#1D4ED8", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" } }, _r);
                })) : null,
              s.skipMemo ? React.createElement("div", { style: { fontSize: 11, color: "#1E40AF", lineHeight: 1.5, whiteSpace: "pre-wrap" } },
                (Array.isArray(s.skipReasons) && s.skipReasons.filter(Boolean).length) ? null : React.createElement("span", { style: { color: "#2563EB", fontWeight: 700, marginRight: 3 } }, "見送り理由"),
                s.skipMemo) : null)
          : (_epReachedAt(s, _alpElc) ? React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "#B91C1C" } }, "見送り理由 未記入") : null)) : null,
        s.rationale ? React.createElement("div", { style: { fontSize: 11, color: "#555", lineHeight: 1.5, whiteSpace: "pre-wrap" } }, "根拠: " + s.rationale) : null,
        s.reflection ? React.createElement("div", { style: { fontSize: 11, color: "#777", lineHeight: 1.5, whiteSpace: "pre-wrap", paddingLeft: 6, borderLeft: "2px solid #e0ddd6" } }, s.reflection) : null
      ),

      React.createElement("div", { style: { flex: "0 1 auto", maxWidth: "100%", background: "#FFFBF5", border: "1px solid #F0E6D2", borderRadius: 6, padding: "6px 10px", display: "flex", flexDirection: "column", gap: 3, overflowX: "auto" } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
          React.createElement("span", { style: { fontSize: 9, color: "#B08968", fontWeight: 700, flexShrink: 0 } }, "想定損益"),
          React.createElement("span", { style: { fontSize: 13 } }, _elHold2AmtNode(s, _alpElc, _cutElc)),
          _elRideMiniNode(s, _alpElc, _cutElc),
          _elRideVals(s, _alpElc, _cutElc) ? React.createElement("span", { style: { display: "inline-flex", alignItems: "baseline", gap: 2 } },
            React.createElement("span", { style: { fontSize: 9, color: "#B08968", fontWeight: 700 } }, "保有"),
            _elHoldMinNode(s, _alpElc, _cutElc)) : null),
        React.createElement("div", { style: { borderTop: "1px dashed #e0d8c8", paddingTop: 3 } }, _elDetailFlowStack(s, _alpElc, _cutElc)),
        ((entered && realPnl != null) || s.priceIn || s.priceOut) ? React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, borderTop: "1px solid #f0ede6", paddingTop: 3, flexWrap: "wrap" } },
          (entered && realPnl != null) ? React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4 } },
            React.createElement("span", { style: { fontSize: 9, color: "#aaa", fontWeight: 700 } }, "実現損益"),
            React.createElement("span", { style: { display: "inline-flex", alignItems: "center", fontSize: 12, fontWeight: 700, color: _elPnlColor(realPnl), whiteSpace: "nowrap" } },
              _tradeAlphaChip(s),
              _gradeBadge(realPnl != null ? _profitGradeFromPnlReal(realPnl, 1) : null),
              _elPnlFmt(realPnl))) : null,
          (s.priceIn || s.priceOut) ? React.createElement("span", { style: { fontSize: 10, color: "#777", whiteSpace: "nowrap" } }, "価格 " + (s.priceIn ? "入" + s.priceIn : "") + (s.priceIn && s.priceOut ? " → " : "") + (s.priceOut ? "出" + s.priceOut : "")) : null) : null
      )
    ),
    onGoDate && React.createElement("div", { style: { textAlign: "right", marginTop: 4 } },
      React.createElement("button", {
        onClick: function(e) { e.stopPropagation(); onGoDate(record.date); },
        style: { fontSize: 10, padding: "3px 8px", background: "#f5f4f0", border: "1px solid #ddd", borderRadius: 4, cursor: "pointer", color: "#666" }
      }, "その日へ→")
    )
  );
}




