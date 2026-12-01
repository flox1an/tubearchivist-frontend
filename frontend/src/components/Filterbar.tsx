import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ChevronDown, LayoutGrid, List, Table2 } from 'lucide-react';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { ViewStyleNamesType, ViewStylesEnum } from '../configuration/constants/ViewStyle';
import updateUserConfig, { UserConfigType } from '../api/actions/updateUserConfig';
import { SortByEnum, SortByType, VideoTypes } from '../api/loader/loadVideoListByPage';
import { useFilterBarTempConf } from '../stores/FilterbarTempConf';
import { useVideoSelectionStore } from '../stores/VideoSelectionStore';
import updateDownloadQueue from '../api/actions/updateDownloadQueue';
import { HideWatchedType } from '../configuration/constants/HideWatched';
import queueReindex from '../api/actions/queueReindex';
import { ChannelBaseOutletContextType } from '../pages/ChannelAbout';
import useIsAdmin from '../functions/useIsAdmin';

type FilterbarProps = {
  viewStyle: ViewStyleNamesType;
  hideWatched: HideWatchedType;
  showSort?: boolean;
  showTypeFilter?: boolean;
};

const Filterbar = ({
  viewStyle,
  hideWatched,
  showSort = true,
  showTypeFilter = false,
}: FilterbarProps) => {
  const isAdmin = useIsAdmin();
  const { userConfig, setUserConfig } = useUserConfigStore();
  const {
    selectedVideoIds,
    clearSelected,
    showSelection,
    setShowSelection,
    selectedAction,
    setSelectedAction,
  } = useVideoSelectionStore();
  const { filterHeight, setFilterHeight } = useFilterBarTempConf();
  const { setStartNotification } = useOutletContext() as ChannelBaseOutletContextType;
  const [menu, setMenu] = useState<'sort' | 'resolution' | null>(null);
  const update = async (config: Partial<UserConfigType>) => {
    const result = await updateUserConfig(config);
    if (result.data) setUserConfig(result.data);
  };
  const actions = [
    {
      label: 'Redownload',
      handler: async (ids: string[]) => {
        await updateDownloadQueue({
          youtubeIdStrings: ids.join(' '),
          autostart: true,
          force: true,
        });
      },
    },
    {
      label: 'Reindex',
      handler: async (ids: string[]) => {
        await queueReindex(ids, 'video');
        setStartNotification?.(true);
      },
    },
  ];
  return (
    <div
      className="filterbar-wrap"
      onKeyDown={event => {
        if (event.key === 'Escape') setMenu(null);
      }}
    >
      <div className="filterbar">
        <div className="filter-chips">
          {(
            [
              ['All', null],
              ['Unwatched', false],
              ['Watched', true],
            ] as const
          ).map(([label, value]) => (
            <button
              key={label}
              className="chip"
              aria-pressed={userConfig[hideWatched] === value}
              onClick={() => update({ [hideWatched]: value })}
            >
              {label}
            </button>
          ))}
          {showTypeFilter && (
            <>
              <span className="filter-divider" />
              {(['videos', 'streams', 'shorts'] as VideoTypes[]).map(type => (
                <button
                  key={type}
                  className="chip capitalize"
                  aria-pressed={userConfig.vid_type_filter === type}
                  onClick={() =>
                    update({ vid_type_filter: userConfig.vid_type_filter === type ? null : type })
                  }
                >
                  {type}
                </button>
              ))}
            </>
          )}
          {isAdmin && (
            <button
              className="chip"
              aria-pressed={showSelection}
              onClick={() => setShowSelection(!showSelection)}
            >
              Select
            </button>
          )}
        </div>
        <div className="filter-tools">
          <div className="filter-menu">
            <button
              className="chip"
              aria-expanded={menu === 'resolution'}
              onClick={() => setMenu(menu === 'resolution' ? null : 'resolution')}
            >
              Resolution{filterHeight ? `: ${filterHeight}p` : ''}
              <ChevronDown size={16} />
            </button>
            {menu === 'resolution' && (
              <div className="menu" role="menu">
                {['', '2160', '1440', '1080', '720', '480', '360'].map(height => (
                  <button
                    role="menuitem"
                    key={height}
                    onClick={() => {
                      setFilterHeight(height);
                      setMenu(null);
                    }}
                  >
                    {height ? `${height}p` : 'Any'}
                  </button>
                ))}
              </div>
            )}
          </div>
          {showSort && (
            <div className="filter-menu">
              <button
                className="chip"
                aria-expanded={menu === 'sort'}
                onClick={() => setMenu(menu === 'sort' ? null : 'sort')}
              >
                Sort <ChevronDown size={16} />
              </button>
              {menu === 'sort' && (
                <div className="menu" role="menu">
                  {Object.entries(SortByEnum).map(([label, value]) => (
                    <button
                      role="menuitem"
                      key={value}
                      onClick={() => {
                        update({ sort_by: value as SortByType });
                        setMenu(null);
                      }}
                    >
                      {userConfig.sort_by === value ? '✓ ' : ''}
                      {label}
                    </button>
                  ))}
                  <hr />
                  {(['asc', 'desc'] as const).map(order => (
                    <button
                      role="menuitem"
                      key={order}
                      onClick={() => {
                        update({ sort_order: order });
                        setMenu(null);
                      }}
                    >
                      {userConfig.sort_order === order ? '✓ ' : ''}
                      {order === 'asc' ? 'Ascending' : 'Descending'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="view-segment" aria-label="View style">
            {(
              [
                [ViewStylesEnum.Grid, 'Grid', LayoutGrid],
                [ViewStylesEnum.List, 'List', List],
                [ViewStylesEnum.Table, 'Table', Table2],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                className="icon-btn"
                aria-label={`${label} view`}
                aria-pressed={userConfig[viewStyle] === value}
                onClick={() => update({ [viewStyle]: value })}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
        </div>
      </div>
      {isAdmin && showSelection && (
        <div className="selection-bar">
          <span>{selectedVideoIds.length} selected</span>
          <button onClick={clearSelected}>Clear</button>
          <select
            aria-label="Selection action"
            defaultValue=""
            onChange={event =>
              setSelectedAction(
                event.target.value === '' ? null : actions[Number(event.target.value)].handler,
              )
            }
          >
            <option value="">Choose action</option>
            {actions.map((action, index) => (
              <option key={action.label} value={index}>
                {action.label}
              </option>
            ))}
          </select>
          <button
            disabled={!selectedAction || !selectedVideoIds.length}
            onClick={() => {
              if (selectedAction) {
                selectedAction(selectedVideoIds);
                setSelectedAction(null);
                clearSelected();
                setShowSelection(false);
              }
            }}
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
};

export default Filterbar;
