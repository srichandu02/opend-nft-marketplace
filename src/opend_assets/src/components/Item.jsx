import React, { useEffect, useState } from "react";
import logo from "../../assets/logo.png";
import { Actor, HttpAgent } from "@dfinity/agent";
import { idlFactory } from "../../../declarations/nft";
import { idlFactory as tokenIdlFactory } from "../../../declarations/token";
import { Principal } from "@dfinity/principal";
import Button from "./Button";
import { opend } from "../../../declarations/opend";
import CURRENT_USER_ID from "../index";
import PriceLabel from "./PriceLabel";
import { opend_assets } from "../../../declarations/opend_assets/index";
import { canisterId } from "../../../declarations/nft/index";

function Item(props) {

  const [name, setName] = useState();
  const [owner, setOwner] = useState();
  const [image, setImage] = useState();
  const [button, setButton] = useState();
  const [priceInput, setPriceInput] = useState();
  const [loaderHidden, setLoaderHidden] = useState(true);
  const [blur, setBlur] = useState();
  const [sellStatus, setSellStatus] = useState("");
  const [priceLabel, setPriceLabel] = useState();

  // FIXED spelling
  const [shouldDisplay, setDisplay] = useState(true);

  const id =
    typeof props.id === "string"
      ? Principal.fromText(props.id)
      : props.id;

  const localHoast = "http://localhost:8080/";

  let NFTActor;
  let price;

  async function loadNFT() {

    console.log("ROLE:", props.role);

    const agent = new HttpAgent({ host: localHoast });
    await agent.fetchRootKey();

    NFTActor = await Actor.createActor(idlFactory, {
      agent,
      canisterId: id,
    });

    const name = await NFTActor.getName();
    const owner = await NFTActor.getOwner();
    const imageData = await NFTActor.getAsset();

    const imageContent = new Uint8Array(imageData);

    const image = URL.createObjectURL(
      new Blob([imageContent.buffer], { type: "image/png" })
    );

    setName(name);
    setOwner(owner.toText());
    setImage(image);

    if (props.role == "collection") {

      const nftIsListed = await opend.isListed(id);

      if (nftIsListed) {

        setOwner("OpenD");
        setBlur({ filter: "blur(4px)" });

      } else {

        setButton(
          <Button handleClick={handlesell} text={"Sell"} />
        );

      }
    }

    else if (props.role == "discover") {

      const originalOwner = await opend.getOriginalOwner(id);

      if (originalOwner.toText() != CURRENT_USER_ID.toText()) {

        setButton(
          <Button handleClick={handleBuy} text={"Buy"} />
        );

      }

      const price = await opend.getListedNFTPrice(id);

      setPriceLabel(
        <PriceLabel sellPrice={price.toString()} />
      );
    }
  }

  useEffect(() => {

    loadNFT();

  }, [props.id]);


  function handlesell() {

    setPriceInput(

      <input
        placeholder="Price in DANG"
        type="number"
        className="price-input"
        onChange={(e) => (price = e.target.value)}
      />

    );

    setButton(

      <Button handleClick={sellItem} text={"Confirm"} />

    );
  }


  async function sellItem() {

    setBlur({ filter: "blur(4px)" });

    setLoaderHidden(false);

    const listingResults = await opend.listItem(
      id,
      Number(price)
    );

    if (listingResults === "success") {

      const openDId = await opend.getOpenDCanisterID();

      const transferResult =
        await NFTActor.transferOwnership(openDId);

      if (transferResult === "success") {

        setLoaderHidden(true);
        setButton();
        setPriceInput();
        setOwner("OpenD");
        setSellStatus("Listed");

      }
    }
  }


  async function handleBuy() {

    console.log("Buy was triggered");

    const agent = new HttpAgent({ host: localHoast });
    await agent.fetchRootKey();

    const tokenActor = await Actor.createActor(tokenIdlFactory,{
      agent,
      canisterId: Principal.fromText("wmio3-kqaaa-aaaaa-aaasq-cai"),
    });

    const sellerId = await opend.getOriginalOwner(id);

    const itemPrice = await opend.getListedNFTPrice(id);

    console.log("Seller:", sellerId.toText());
    console.log("Price:", itemPrice.toString());

    const result = await tokenActor.transfer(
      sellerId,
      itemPrice
    );

    console.log("Token transfer result:", result);

    if(result=="success"){

      const transferResult =
        await opend.completePurchase(
          id,
          sellerId,
          CURRENT_USER_ID
        );

      console.log("purchase result:", transferResult);

      // FIXED spelling
      setDisplay(false);

      window.location.reload();

    }
  }


  return (

    <div style={{display: shouldDisplay ? "inline" : "none"}} className="disGrid-item">

      <div className="disPaper-root disCard-root makeStyles-root-17 disPaper-elevation1 disPaper-rounded">

        <img
          className="disCardMedia-root makeStyles-image-19 disCardMedia-media disCardMedia-img"
          src={image}
          style={blur}
        />

        <div
          className="lds-ellipsis"
          hidden={loaderHidden}
        >
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>

        <div className="disCardContent-root">

          {priceLabel}

          <h2 className="disTypography-root makeStyles-bodyText-24 disTypography-h5 disTypography-gutterBottom">

            {name}

            <span className="purple-text">
              {" "}
              {sellStatus}
            </span>

          </h2>

          <p className="disTypography-root makeStyles-bodyText-24 disTypography-body2 disTypography-colorTextSecondary">

            Owner: {owner}

          </p>

          {priceInput}

          {button}

        </div>

      </div>

    </div>

  );
}

export default Item;
