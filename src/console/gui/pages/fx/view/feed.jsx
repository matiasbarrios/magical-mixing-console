// Requirements
import { useBusInsertOn, useFxFeed } from '@magical-mixing/mixers-react';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import { Flex, Text } from '@radix-ui/themes';
import { Fragment } from 'react';
import { useLanguage } from '../../../components/language';
import { Label, LabelControlTable, LABEL_WIDTH } from '../../../components/base/labelControlTable';
import { ICON_STYLE } from '../../../helpers/values';
import Link from '../../../components/base/link';
import { BusIconNameLinkLabeled } from '../../bus/view/name';


// Constants
const FLEX_STYLE = { display: 'flex' };


// Internal
// The icon sits in a flex box of its own: inline, it rides the text baseline and sits low.
const InsertOffMark = ({ busId, controlSize, withText }) => {
    const { t } = useLanguage();
    const { has, value } = useBusInsertOn(busId);
    if (!has || value !== false) return null;
    return (
        <Flex align="center" gapX="1" wrap="nowrap">
            <Text size={controlSize} color="amber" style={FLEX_STYLE}>
                <ExclamationTriangleIcon style={ICON_STYLE} />
            </Text>
            {withText && (
                <Text size={controlSize} color="amber" wrap="nowrap">{ t('Inactive in bus') }</Text>
            )}
        </Flex>
    );
};


const Buses = ({
    busIds, controlSize, tab, insertOffText = false,
}) => busIds.map((busId, i) => (
    <Fragment key={busId}>
        {i > 0 && <Text size={controlSize} color="gray" as="span">+</Text>}
        <BusIconNameLinkLabeled busId={busId} size={controlSize} variant="ghost" tab={tab} />
        {tab === 'insert' && (
            <InsertOffMark busId={busId} controlSize={controlSize} withText={insertOffText} />
        )}
    </Fragment>
));


const Gray = ({ children, controlSize }) => (
    <Text size={controlSize} color="gray" wrap="nowrap">{ children }</Text>
);


// Next to a mode that says the FX is inserted, so the contradiction is what asks for the fix
const NO_BUS = 'No bus assigned';


const Warning = ({ text, controlSize }) => (
    <Flex align="center" gapX="1" wrap="nowrap">
        <Text size={controlSize} color="amber" style={FLEX_STYLE}>
            <ExclamationTriangleIcon style={ICON_STYLE} />
        </Text>
        <Text size={controlSize} color="amber" wrap="nowrap">{ text }</Text>
    </Flex>
);


// Exported
export const fxFeedNote = (feed) => {
    if (!feed.has) return null;
    if (feed.state === 'silent' || feed.state === 'notInserted') return NO_BUS;
    return null;
};


export const FxFeed = ({
    fxId, controlSize = '2', linkToFx = false, insertOffText = false,
}) => {
    const { t } = useLanguage();
    const feed = useFxFeed(fxId);

    if (!feed.has) return null;

    const {
        state, sources, inserts, effectBusIds,
    } = feed;

    return (
        <Flex align="center" gapX="1" gapY="1" minWidth="0" wrap="wrap">
            {state === 'effectBus' && <Buses busIds={effectBusIds} controlSize={controlSize} tab="fx" />}
            {state === 'fed' && (
                <>
                    <Buses busIds={sources} controlSize={controlSize} tab="fx" />
                    {effectBusIds.length > 0 && (
                        <>
                            <Gray controlSize={controlSize}>→</Gray>
                            <Buses busIds={effectBusIds} controlSize={controlSize} tab="fx" />
                        </>
                    )}
                </>
            )}
            {state === 'inserted' && (
                <Buses busIds={inserts} controlSize={controlSize} tab="insert" insertOffText={insertOffText} />
            )}
            {state === 'silent' && (
                <>
                    {linkToFx ? (
                        <Link to={`/fx/${fxId}`} size={controlSize} variant="ghost" color="amber">
                            <Warning text={t(NO_BUS)} controlSize={controlSize} />
                        </Link>
                    ) : <Warning text={t(NO_BUS)} controlSize={controlSize} />}
                    { /* Still where it returns, so there is a bus to follow from here */ }
                    {effectBusIds.length > 0 && (
                        <>
                            <Gray controlSize={controlSize}>→</Gray>
                            <Buses busIds={effectBusIds} controlSize={controlSize} tab="fx" />
                        </>
                    )}
                </>
            )}
            { /* An FX that can only be inserted waits for a bus without anything being wrong */ }
            {state === 'notInserted' && <Gray controlSize={controlSize}>{ t(NO_BUS) }</Gray>}
        </Flex>
    );
};


// `detailed` says what a mark means, where there is room for it
export default ({ fxId, controlSize = '2', detailed = false }) => {
    const { t } = useLanguage();
    const feed = useFxFeed(fxId);

    if (!feed.has) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Result') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <FxFeed fxId={fxId} controlSize={controlSize} insertOffText={detailed} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};
