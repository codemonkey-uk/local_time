export function startBackground(action)
{
    function statusString(status)
    {
        if (status==1)
            return "On Everywhere";
        else if (status==2)
            return "On Temporarily";
        else if (status==3)
            return "On for Selected Text";
        else // status == 4 
            return "Off";
    }

    function statusIcon(status)
    {
        if (status==1)
            return "button.png";
        else if (status==2)
            return "button-temp.png";
        else if (status==3)
            return "button-partial.png";
        else // status == 4 
            return "button-grey.png";
    }

    function onError(error) 
    {
        console.log("Error: "+JSON.stringify(error));
        action.setTitle(
            {title :"Localise: Unresponsive, try reloading."}
        );
        action.setIcon(
            {path: statusIcon(0)}
        ).catch(
            ()=>{console.log("Error setting error icon");}
        );
    }

    function messageContentScript(tab_id, message)
    {
        browser.tabs.sendMessage(
            tab_id,
            {greeting: message}
        ).then(response => {
            action.setTitle(
                {title :"Localise: " + statusString(response.response)}
            );
            action.setIcon(
                {tabId: tab_id, path: statusIcon(response.response)}
            ).catch(onError);
        }).catch(onError);
    }

    action.onClicked.addListener((tab) => {
        messageContentScript(tab.id, "toggle");
    });

    browser.tabs.onActivated.addListener((activeInfo) => {
        messageContentScript(activeInfo.tabId, "check");
    });

    browser.tabs.onUpdated.addListener((tabId) => {
        messageContentScript(tabId, "check");
    });
}
